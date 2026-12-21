import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import levelsData from '../levels/levels.json';
import tutorialData from '../levels/tutorial.json';
import { BLOCK_COLOR_PALETTE, QuantumBreakoutEngine } from '../engine/QuantumBreakoutEngine.js';
import { drawGame } from '../rendering/drawGame';
import { SoundController } from '../audio/sound';
import type { GameSettings } from '../../storage/progress';

interface GameCanvasProps {
  phase: number;
  initialScore: number;
  initialLives: number;
  tutorial?: boolean;
  hardcore?: boolean;
  settings: GameSettings;
  onSettingsChange: (settings: GameSettings) => void;
  onFinish: (result: { outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string; hardcoreWave?: number; hardcoreElapsedSeconds?: number; hardcoreStats?: { collisions: number; tunnelAttempts: number; tunnelSuccesses: number }; finalCapture?: string }) => void;
  onLeave: () => void;
  onOpenStrategies: () => void;
  onTutorialSkip: () => void;
}

interface Snapshot {
  status: string;
  score: number;
  lives: number;
  particles: number;
  blocks: number;
  phase: number;
  phases: number;
  stats: { collisions: number; tunnelAttempts: number; tunnelSuccesses: number };
  lastBlockRemaining: number | null;
  cascade: { active: boolean; generation: number; activeNeutrinos: number };
  recoveryRemaining: number;
  planningRemaining: number;
  planningKind: string | null;
  launchAngle: number;
  entanglementPreviewResistance: number | null;
  entanglementOptions: number[];
  entanglementSelectedCount: number;
  hardPowerState: { entanglementUsed: boolean; atomicUses: number; atomicCooldownCycles: number; wormholeCooldownCycles: number; wormholes: Array<{ row: number; column: number }> };
  hardcore: boolean;
  hardcoreWave: number;
  hardcoreElapsedSeconds: number;
}

type EngineLevel = {
  id: string; name?: string; layout: string[]; campaignLevel?: number; difficulty?: string; tutorial?: boolean; boss?: boolean; hardcore?: boolean; descendingNumberedBlocks?: boolean;
  atomLabels?: Record<string, string>; wordLabels?: Record<string, string>; moleculeBonds?: string[][]; scientificCaption?: string; lastBlockChallenge?: boolean;
  guaranteedPowerups?: Record<string, string>;
  movingStones?: { timeToCriticalSeconds: number; stepSeconds?: number; spawnIntervalSeconds?: number; maxActive?: number };
  slitGate?: { row: number; mode: string; openings: number[]; segments?: number[][]; movesWithStones?: boolean; splitCount?: number };
  slitGates?: { row: number; mode: string; openings: number[]; segments?: number[][]; movesWithStones?: boolean; splitCount?: number }[];
};

const hardcoreData: EngineLevel[] = [{ id: 'hardcore-wave-1', name: 'Hardcore · onda 1', layout: ['............','............','..1.2.3.4...','..2.3.4.5...','............','...MMMM.....','............'], campaignLevel: 10, difficulty: 'Hardcore', hardcore: true, descendingNumberedBlocks: true, guaranteedPowerups: { '2,2': 'add-three', '2,8': 'triple' }, movingStones: { timeToCriticalSeconds: 120, spawnIntervalSeconds: 24, maxActive: 12 } }];

export function GameCanvas({ phase, initialScore, initialLives, tutorial = false, hardcore = false, settings, onSettingsChange, onFinish, onLeave, onOpenStrategies, onTutorialSkip }: GameCanvasProps) {
  const activeLevels: EngineLevel[] = tutorial ? tutorialData as unknown as EngineLevel[] : hardcore ? hardcoreData : levelsData as unknown as EngineLevel[];
  const scientificCaption = tutorial ? undefined : activeLevels[phase]?.scientificCaption;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<QuantumBreakoutEngine | null>(null);
  const soundRef = useRef<SoundController | null>(null);
  const settingsRef = useRef(settings);
  const callbacksRef = useRef({ onFinish, onLeave });
  const keysRef = useRef(new Set<string>());
  const launcherPointerIdRef = useRef<number | null>(null);
  const atomicAnimationTimerRef = useRef<number | null>(null);
  const [atomicCutscene, setAtomicCutscene] = useState<{ x: number; y: number; startedAt: number; stage: 'fall' | 'blast' } | null>(null);
  const atomicCutsceneRef = useRef<{ x: number; y: number; startedAt: number; stage: 'fall' | 'blast' } | null>(null);
  const wormholeTimerRef = useRef<number | null>(null);
  const [wormholeSeconds, setWormholeSeconds] = useState<number | null>(null);
  const [launcherAiming, setLauncherAiming] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>({ status: 'ready', score: 0, lives: 1, particles: 1, blocks: 0, phase: tutorial || hardcore ? 0 : phase + 1, phases: activeLevels.length, stats: { collisions: 0, tunnelAttempts: 0, tunnelSuccesses: 0 }, lastBlockRemaining: null, cascade: { active: false, generation: 0, activeNeutrinos: 0 }, recoveryRemaining: 0, planningRemaining: 0, planningKind: null, launchAngle: 0, entanglementPreviewResistance: null, entanglementOptions: [], entanglementSelectedCount: 0, hardPowerState: { entanglementUsed: false, atomicUses: 0, atomicCooldownCycles: 0, wormholeCooldownCycles: 0, wormholes: [] }, hardcore: false, hardcoreWave: 0, hardcoreElapsedSeconds: 0 });
  const [tutorialNotice, setTutorialNotice] = useState<{ label: string; text: string } | null>(() => tutorial ? { label: 'CONTROLES', text: 'Deslize para mover a plataforma.' } : null);
  const tutorialNoticeRef = useRef(tutorialNotice);
  const tutorialNoticeQueue = useRef<Array<{ label: string; text: string }>>([]);
  const showTutorialNoticeRef = useRef<(notice: { label: string; text: string }) => void>(() => {});
  const closeTutorialNoticeRef = useRef<() => void>(() => {});
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [selectedHardPower, setSelectedHardPower] = useState<'wormholes' | 'atomic-bomb' | null>(null);
  const strategicPauseRef = useRef(false);
  const [atomicTarget, setAtomicTarget] = useState<{ id: string; x: number; y: number; count: number } | null>(null);
  const [showEntanglementDetails, setShowEntanglementDetails] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(document.documentElement.classList.contains('game-expanded'));
  const [showMoveHint, setShowMoveHint] = useState(tutorial || phase < 10);

  settingsRef.current = settings;
  atomicCutsceneRef.current = atomicCutscene;
  strategicPauseRef.current = selectedHardPower !== null || atomicCutscene !== null;
  callbacksRef.current = { onFinish, onLeave };
  showTutorialNoticeRef.current = (notice) => {
    if (tutorialNoticeRef.current) tutorialNoticeQueue.current.push(notice);
    else { tutorialNoticeRef.current = notice; setTutorialNotice(notice); }
  };
  closeTutorialNoticeRef.current = () => {
    const next = tutorialNoticeQueue.current.shift() ?? null;
    tutorialNoticeRef.current = next;
    setTutorialNotice(next);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sound = new SoundController(settingsRef.current);
    soundRef.current = sound;
    const engine = new QuantumBreakoutEngine(activeLevels, {
      reducedMotion: settingsRef.current.reducedMotion,
      onSnapshot: (next) => setSnapshot(next as Snapshot),
      onEnd: (result) => {
        if (hardcore) {
          const context = canvas.getContext('2d');
          if (context && atomicCutsceneRef.current) drawGame(context, engine, canvas.clientWidth, canvas.clientHeight, settingsRef.current.reducedMotion, { ...atomicCutsceneRef.current, progress: Math.min(1, (performance.now() - atomicCutsceneRef.current.startedAt) / (atomicCutsceneRef.current.stage === 'fall' ? 900 : 1350)) });
        }
        let finalCapture: string | undefined;
        if (hardcore) { try { finalCapture = canvas.toDataURL('image/jpeg', 0.72); } catch { finalCapture = undefined; } }
        callbacksRef.current.onFinish({ ...result, finalCapture });
      },
      onEvent: (event) => {
        if (event.type === 'sound') sound.play(event.tone as Parameters<SoundController['play']>[0]);
        if (event.type === 'quantum-tunneling') sound.play('tunnel');
        if (event.type === 'powerup') sound.play('powerup');
        if (event.type === 'quantum-result') sound.play(event.result === 'success' ? 'neutrino-success' : 'neutrino-fail');
        if (event.type === 'cinematic') sound.setCinematicMode(event.active);
        if (event.type === 'tutorial-event' && tutorial) {
          showTutorialNoticeRef.current({ label: event.label, text: event.text });
        }
      },
    });
    engineRef.current = engine;
    engine.startLevel(phase, { score: initialScore, lives: initialLives });

    let frame = 0;
    let previous = performance.now();
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, settingsRef.current.quality === 'high' ? 2 : 1.25));
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const context = canvas.getContext('2d');
      if (!context) return;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.resize(rect.width, rect.height);
      engine.emitSnapshot();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    let rendering = true;
    const draw = (now: number) => {
      if (document.hidden) {
        rendering = false;
        return;
      }
      const dt = now - previous;
      previous = now;
      const context = canvas.getContext('2d');
      if (context) {
        const engineDt = Math.min(dt, 50);
        const keySet = keysRef.current;
        const direction = (keySet.has('ArrowRight') || keySet.has('d') || keySet.has('D') ? 1 : 0)
          - (keySet.has('ArrowLeft') || keySet.has('a') || keySet.has('A') ? 1 : 0);
        if (direction) engine.setTarget(engine.paddle.targetX + direction * engineDt * 0.76);
        engine.update(dt);
        drawGame(context, engine, canvas.clientWidth, canvas.clientHeight, settingsRef.current.reducedMotion, atomicCutsceneRef.current ? { ...atomicCutsceneRef.current, progress: Math.min(1, (now - atomicCutsceneRef.current.startedAt) / (atomicCutsceneRef.current.stage === 'fall' ? 900 : 1350)) } : undefined);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const pauseToggle = () => {
      if (strategicPauseRef.current) return;
      if (engine.status === 'playing' || engine.status === 'ready') engine.pause();
      else if (engine.status === 'paused') engine.resume();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp'].includes(event.key)) event.preventDefault();
      keysRef.current.add(event.key);
      if ((event.key === ' ' || event.key === 'ArrowUp') && engine.status === 'ready') {
        sound.unlock();
        engine.launch();
      }
      if (event.key === 'Escape' || event.key.toLowerCase() === 'p') pauseToggle();
    };
    const onKeyUp = (event: KeyboardEvent) => keysRef.current.delete(event.key);
    const onBlur = () => {
      keysRef.current.clear();
      engine.pause();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        onBlur();
        rendering = false;
        cancelAnimationFrame(frame);
      } else if (!rendering) {
        previous = performance.now();
        rendering = true;
        frame = requestAnimationFrame(draw);
      }
    };
    const onFullscreenChange = () => setIsFullscreen(document.documentElement.classList.contains('game-expanded'));
    window.addEventListener('game-expanded', onFullscreenChange);
    onFullscreenChange();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('game-expanded', onFullscreenChange);
      if (atomicAnimationTimerRef.current !== null) window.clearTimeout(atomicAnimationTimerRef.current);
      atomicAnimationTimerRef.current = null;
      if (wormholeTimerRef.current !== null) window.clearInterval(wormholeTimerRef.current);
      wormholeTimerRef.current = null;
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
    };
  }, [phase, initialLives, initialScore, tutorial, hardcore]);

  useEffect(() => {
    soundRef.current?.configure(settings);
  }, [settings]);

  useEffect(() => {
    const timer = showMoveHint ? window.setTimeout(() => setShowMoveHint(false), 5000) : null;
    return () => { if (timer !== null) window.clearTimeout(timer); };
  }, [showMoveHint]);

  useEffect(() => {
    if (!tutorialNotice) return;
    const timer = window.setTimeout(() => closeTutorialNoticeRef.current(), 5000);
    return () => window.clearTimeout(timer);
  }, [tutorialNotice]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const engine = engineRef.current;
    if (!canvas || !engine) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, settings.quality === 'high' ? 2 : 1.25));
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    canvas.getContext('2d')?.setTransform(dpr, 0, 0, dpr, 0, 0);
    engine.resize(rect.width, rect.height);
  }, [settings.quality]);

  const isLauncherPhase = (engine: QuantumBreakoutEngine) => (engine.levels[engine.levelIndex]?.campaignLevel ?? 0) >= 7;

  const updateLauncherAim = (engine: QuantumBreakoutEngine, x: number, y: number) => {
    if (!isLauncherPhase(engine) || engine.status !== 'ready' || !engine.particles.some((particle) => particle.attached)) return false;
    const pivotY = engine.paddle.y - engine.paddle.height / 2;
    engine.setLaunchAngle(Math.atan2(x - engine.paddle.x, Math.max(2, pivotY - y)));
    return true;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const engine = engineRef.current;
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (!engine || atomicCutscene) return;
    if (launcherPointerIdRef.current === event.pointerId) updateLauncherAim(engine, x, y);
    else if (!isLauncherPhase(engine) || engine.status !== 'ready') engine.setTarget(x);
    setShowMoveHint(false);
  };

  const finishWormholePlacement = (expired = false) => {
    const engine = engineRef.current;
    if (wormholeTimerRef.current !== null) window.clearInterval(wormholeTimerRef.current);
    wormholeTimerRef.current = null;
    if (expired && engine && engine.hardPowerState.wormholes.length < 2) {
      engine.hardPowerState.wormholes.length = 0;
      engine.emitSnapshot();
    }
    setWormholeSeconds(null);
    setSelectedHardPower(null);
    engine?.resume();
  };

  const beginWormholePlacement = () => {
    const engine = engineRef.current;
    if (!engine || engine.status !== 'playing') return;
    engine.hardPowerState.wormholes.length = 0;
    engine.pause();
    setSelectedHardPower('wormholes');
    setWormholeSeconds(3);
    const deadline = performance.now() + 3000;
    wormholeTimerRef.current = window.setInterval(() => {
      const remaining = Math.max(0, deadline - performance.now());
      setWormholeSeconds(Math.ceil(remaining / 1000));
      if (remaining <= 0) finishWormholePlacement(true);
    }, 100);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* pointer capture is optional */ }
    soundRef.current?.unlock();
    const rect = event.currentTarget.getBoundingClientRect();
    const engine = engineRef.current;
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (atomicCutscene) return;
    if (engine && isLauncherPhase(engine) && engine.status === 'ready' && engine.particles.some((particle) => particle.attached) && !selectedHardPower) {
      launcherPointerIdRef.current = event.pointerId;
      updateLauncherAim(engine, x, y);
      setLauncherAiming(true);
      return;
    }
    engine?.setTarget(x);
    if (selectedHardPower === 'atomic-bomb') {
      if (!engine) return;
      const target = engine.blockAtPoint(x, y);
      engine.previewAtomicBomb(x, y);
      setAtomicTarget(target ? { id: target.id, x: target.x, y: target.y, count: engine.entanglementMembers(target).length } : null);
      return;
    }
    if (selectedHardPower === 'wormholes') {
      if (engine?.placeWormhole(x, y)) finishWormholePlacement();
      return;
    }
    engine?.launch();
  };

  const confirmAtomicTarget = () => {
    const engine = engineRef.current;
    if (!engine || !atomicTarget) return;
    const target = engine.blocks.find((block) => block.id === atomicTarget.id);
    if (!target) return;
    setAtomicCutscene({ x: target.x, y: target.y, startedAt: performance.now(), stage: 'fall' });
    setSelectedHardPower(null);
    setAtomicTarget(null);
    atomicAnimationTimerRef.current = window.setTimeout(() => {
      setAtomicCutscene({ x: target.x, y: target.y, startedAt: performance.now(), stage: 'blast' });
      engine.activateAtomicBomb(target.x, target.y);
      engine.beginAtomicSlowdown(2);
      engine.resume();
      atomicAnimationTimerRef.current = window.setTimeout(() => {
        atomicAnimationTimerRef.current = null;
        setAtomicCutscene(null);
      }, 1350);
    }, 900);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (launcherPointerIdRef.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const engine = engineRef.current;
    if (engine) updateLauncherAim(engine, event.clientX - rect.left, event.clientY - rect.top);
    launcherPointerIdRef.current = null;
    setLauncherAiming(false);
    if (engine?.status === 'ready') engine.launch();
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (launcherPointerIdRef.current !== event.pointerId) return;
    launcherPointerIdRef.current = null;
    setLauncherAiming(false);
  };

  const togglePause = () => {
    if (wormholeTimerRef.current !== null || selectedHardPower === 'atomic-bomb' || atomicCutscene) return;
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.status === 'playing' || engine.status === 'ready') engine.pause();
    else if (engine.status === 'paused') engine.resume();
  };

  const restart = () => {
    engineRef.current?.startLevel(phase, { score: 0, lives: 1 });
  };

  const fullscreen = () => {
    const root = document.documentElement;
    root.classList.toggle('game-expanded');
    setIsFullscreen(root.classList.contains('game-expanded'));
    window.dispatchEvent(new Event('game-expanded'));
  };

  const toggleMasterMute = () => onSettingsChange({ ...settings, muted: !settings.muted });

  return (
    <section className="game-shell" aria-label="Área de jogo">
      <header className="game-hud">
        <button className="icon-button" type="button" onClick={onLeave} aria-label="Voltar ao menu" title="Menu">⌂</button>
        <div className="hud-metric"><span>{tutorial ? 'TUTORIAL' : hardcore ? 'HARDCORE' : 'FASE'}</span><strong>{tutorial ? 'CAFÉ' : hardcore ? `ONDA ${snapshot.hardcoreWave || 1}` : String(snapshot.phase).padStart(2, '0')}<small>{tutorial || hardcore ? '' : ` / ${snapshot.phases}`}</small></strong></div>
        <div className="hud-metric"><span>PONTOS</span><strong>{snapshot.score.toLocaleString('pt-BR')}</strong></div>
        <div className="hud-metric hud-lives"><span>VIDAS</span><strong aria-label={`${snapshot.lives} vidas`}>{'●'.repeat(Math.max(0, snapshot.lives))}<i>{'○'.repeat(Math.max(0, 3 - snapshot.lives))}</i></strong></div>
        <button className="icon-button" type="button" onClick={fullscreen} aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'} title={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}>{isFullscreen ? '↙' : '⛶'}</button>
        <button className="icon-button" type="button" onClick={toggleMasterMute} aria-label={settings.muted ? 'Ativar áudio' : 'Silenciar áudio'} title={settings.muted ? 'Ativar áudio' : 'Silenciar áudio'}>{settings.muted ? '🔇' : '🔊'}</button>
        <button className="icon-button" type="button" onClick={togglePause} aria-label={snapshot.status === 'paused' ? 'Retomar' : 'Pausar'} title={snapshot.status === 'paused' ? 'Retomar' : 'Pausar'}>{snapshot.status === 'paused' ? '▶' : 'Ⅱ'}</button>
      </header>
      {!tutorial && (hardcore || phase >= 70) && <div className="hard-power-toolbar" aria-label="Poderes avançados">
        {(hardcore || phase >= 70) && <button className={`hard-power-icon-button${snapshot.hardPowerState.entanglementUsed ? ' is-used' : ''}`} type="button" aria-label={snapshot.hardPowerState.entanglementUsed ? 'Emaranhamento · usado' : 'Emaranhamento · escolher número'} title={snapshot.hardPowerState.entanglementUsed ? 'Emaranhamento usado nesta fase' : 'Emaranhamento: escolher resistência'} disabled={snapshot.hardPowerState.entanglementUsed || !['ready', 'playing'].includes(snapshot.status) || Boolean(atomicCutscene)} onClick={() => { setShowEntanglementDetails(false); engineRef.current?.beginEntanglementSelection(); }}>
          <img src={`${import.meta.env.BASE_URL}assets/game/powers/entanglement/entanglement-icon.webp`} alt="" />
        </button>}
        {(hardcore || phase >= 80) && <button className={`hard-power-icon-button${selectedHardPower === 'wormholes' ? ' is-selected' : ''}`} type="button" aria-label={snapshot.hardPowerState.wormholeCooldownCycles > 0 ? `Portal recarrega em ${snapshot.hardPowerState.wormholeCooldownCycles} ciclos` : 'Posicionar par de portais'} title={snapshot.hardPowerState.wormholeCooldownCycles > 0 ? `Portais · ${snapshot.hardPowerState.wormholeCooldownCycles} ciclos` : 'Posicionar portais'} disabled={snapshot.hardPowerState.wormholeCooldownCycles > 0 || snapshot.status !== 'playing' || Boolean(atomicCutscene)} onClick={beginWormholePlacement}>
          <img src={`${import.meta.env.BASE_URL}assets/game/powers/wormhole/wormhole-icon.webp`} alt="" />
          {snapshot.hardPowerState.wormholes.length > 0 && <span className="power-count">{snapshot.hardPowerState.wormholes.length}/2</span>}
        </button>}
        {(hardcore || phase >= 90) && <button className={`hard-power-icon-button${selectedHardPower === 'atomic-bomb' ? ' is-selected' : ''}`} type="button" aria-label={snapshot.hardPowerState.atomicUses >= 2 ? 'Bomba atômica sem usos' : snapshot.hardPowerState.atomicCooldownCycles > 0 ? `Bomba recarrega em ${snapshot.hardPowerState.atomicCooldownCycles} ciclos` : `Bomba atômica: ${2 - snapshot.hardPowerState.atomicUses} usos`} title={snapshot.hardPowerState.atomicCooldownCycles > 0 ? `Bomba · ${snapshot.hardPowerState.atomicCooldownCycles} ciclos` : `Bomba atômica · ${2 - snapshot.hardPowerState.atomicUses}/2`} disabled={snapshot.hardPowerState.atomicUses >= 2 || snapshot.hardPowerState.atomicCooldownCycles > 0 || snapshot.status !== 'playing' || Boolean(atomicCutscene)} onClick={() => { engineRef.current?.pause(); setAtomicTarget(null); setSelectedHardPower('atomic-bomb'); }}>
          <img src={`${import.meta.env.BASE_URL}assets/game/powers/atomic-bomb/atomic-bomb-icon.webp`} alt="" />
          <span className="power-count">{2 - snapshot.hardPowerState.atomicUses}/2</span>
        </button>}
        {selectedHardPower && <span className="hard-power-hint">{selectedHardPower === 'atomic-bomb' ? 'Escolha o alvo e confirme a detonação.' : 'Toque no campo para posicionar os portais.'}</span>}
      </div>}
      {tutorial && <div className="tutorial-action-bar"><button className="tutorial-skip" type="button" onClick={onTutorialSkip}>Pular tutorial</button></div>}
      <div className="canvas-wrap">
        {wormholeSeconds !== null && <div className="wormhole-placement-timer" role="timer" aria-live="assertive">PORTAIS · {wormholeSeconds} s</div>}
        <canvas ref={canvasRef} className="game-canvas" data-testid="game-canvas" onPointerMove={onPointerMove} onPointerDown={onPointerDown} aria-label={phase >= 70 && phase < 80 ? 'Campo do jogo com canhão lançador; segure, arraste e solte para lançar' : 'Jogo de quebrar blocos; mova a plataforma com o mouse, toque ou setas'} data-launch-angle={phase >= 70 && phase < 80 ? snapshot.launchAngle.toFixed(2) : undefined} data-launch-status={phase >= 70 && phase < 80 ? snapshot.status : undefined} role="application" tabIndex={0} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel} />
        {phase >= 70 && phase < 80 && snapshot.status === 'ready' && <div className="launcher-aim-hint" role="status">{launcherAiming ? 'Mire com o canhão · solte para lançar' : 'Segure e arraste para mirar · solte para lançar'}</div>}
        {showMoveHint && <div className="game-move-hint" aria-live="polite">{tutorial && <span className="tutorial-finger" aria-hidden="true">☝</span>}{tutorial ? 'Deslize para mover · mouse ou setas no computador' : '← Deslize para mover →'}</div>}
        {snapshot.status === 'planning' && snapshot.planningKind === 'entanglement' && <div className="game-overlay planning-overlay entanglement-overlay" role="dialog" aria-modal="true" aria-labelledby="entanglement-title">
          <div className="overlay-card">
            <p className="eyebrow">EMARANHAMENTO · 30 SEGUNDOS</p><h2 id="entanglement-title">Escolha os blocos numéricos</h2>
            <p>Conecte blocos de mesma resistência. Cada impacto gera o dobro de dano, compartilhado entre os integrantes. Selecione o número e ajuste o grupo abaixo.</p>
            <strong className="planning-clock" role="timer">{Math.ceil(snapshot.planningRemaining)} s</strong>
            <div className="entanglement-symbol-legend" aria-label="Símbolos dos blocos emaranhados">∞ <span>·</span> Ψ <span>·</span> ↔</div>
            <div className="entanglement-options" aria-label="Resistências disponíveis">
              {snapshot.entanglementOptions.map((resistance) => {
                const optionColor = BLOCK_COLOR_PALETTE[(resistance - 1) % BLOCK_COLOR_PALETTE.length];
                return <button key={resistance} className={`entanglement-option${snapshot.entanglementPreviewResistance === resistance ? ' is-selected' : ''}`} style={{ '--entanglement-color': optionColor } as CSSProperties & { '--entanglement-color': string }} type="button" aria-pressed={snapshot.entanglementPreviewResistance === resistance} onClick={() => engineRef.current?.selectEntanglementResistance(resistance)}>Número {resistance}<small>{engineRef.current?.blocks.filter((block) => !block.indestructible && !block.special && block.blockType === 'common' && block.resistanceOriginal === resistance).length} blocos</small></button>;
              })}
            </div>
            <p aria-live="polite">{snapshot.entanglementSelectedCount} blocos selecionados · mínimo 2</p>
            <div className="entanglement-members" aria-label="Ajustar integrantes">
              {engineRef.current?.entanglementCandidates().map((block) => <button key={block.id} type="button" aria-label={`Bloco linha ${block.row + 1}, coluna ${block.column + 1}`} aria-pressed={engineRef.current?.entanglementSelectedIds.has(block.id)} onClick={() => engineRef.current?.toggleEntanglementBlock(block.id)}>{block.resistanceOriginal}<small>L{block.row + 1} C{block.column + 1}</small></button>)}
            </div>
            <button className="text-button" type="button" aria-expanded={showEntanglementDetails} onClick={() => setShowEntanglementDetails((shown) => !shown)}>{showEntanglementDetails ? 'Ocultar explicação' : 'Entender mais'}</button>
            {showEntanglementDetails && <p className="entanglement-explanation">Ao atingir um bloco marcado, o dobro da força do elétron é dividido pelos integrantes sobreviventes. Com cinco blocos e força 1, cada um recebe 0,4 de dano. Fótons compartilham o dobro da resistência restante do alvo. Neutrinos destroem apenas seus alvos. Um último integrante volta ao comportamento normal. Dano fracionário se acumula. Cada integrante destruído concede seus próprios pontos.</p>}
            {(hardcore || phase >= 80) && <p>Transporte um integrante pelo Buraco de Minhoca: o vínculo continua ativo.</p>}
            {(hardcore || phase >= 90) && <p>Acerte um integrante com o centro da Bomba Atômica para destruir todo o grupo.</p>}
            <button className="button button-secondary" type="button" onClick={onOpenStrategies}>Ver estratégias</button>
          </div>
        </div>}
        {selectedHardPower === 'atomic-bomb' && <div className="atomic-target-panel">
          <p aria-live="polite">{atomicTarget?.count ? `COMBO QUÂNTICO · Emaranhamento + Bomba Atômica: ${atomicTarget.count} blocos` : 'Acerte diretamente um bloco emaranhado para destruir o grupo. Toque no alvo e confirme.'}</p>
          <button className="button button-primary" type="button" disabled={!atomicTarget} onClick={confirmAtomicTarget}>Confirmar detonação</button>
          <button className="text-button" type="button" onClick={() => { if (engineRef.current) engineRef.current.atomicPreviewBlockId = null; setAtomicTarget(null); setSelectedHardPower(null); engineRef.current?.resume(); }}>Cancelar</button>
        </div>}
        {snapshot.lastBlockRemaining !== null && <div className={`last-block-timer${snapshot.lastBlockRemaining <= 10 ? ' is-critical' : snapshot.lastBlockRemaining <= 20 ? ' is-warning' : ''}`} role="timer" aria-live="off">{String(Math.floor(snapshot.lastBlockRemaining / 60)).padStart(2,'0')}:{String(Math.ceil(snapshot.lastBlockRemaining % 60)).padStart(2,'0')}</div>}
        {snapshot.status === 'paused' && !atomicCutscene && wormholeSeconds === null && selectedHardPower !== 'atomic-bomb' && (
          <div className="game-overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
            <div className="overlay-card">
              <p className="eyebrow">PARTIDA PAUSADA</p><h2 id="pause-title">{pauseSettingsOpen ? 'Configurações' : 'Respire e continue'}</h2>
              {pauseSettingsOpen ? <>
                <label className="pause-setting"><span>Trilha sonora</span><input type="checkbox" checked={settings.musicOn} onChange={(event) => onSettingsChange({ ...settings, musicOn: event.target.checked })} /></label>
                <label className="pause-setting"><span>Música · {Math.round(settings.musicVolume * 100)}%</span><input type="range" min="0" max="1" step="0.05" value={settings.musicVolume} onChange={(event) => onSettingsChange({ ...settings, musicVolume: Number(event.target.value) })} /></label>
                <label className="pause-setting"><span>Efeitos sonoros</span><input type="checkbox" checked={settings.soundOn} onChange={(event) => onSettingsChange({ ...settings, soundOn: event.target.checked })} /></label>
                <label className="pause-setting"><span>Efeitos · {Math.round(settings.soundVolume * 100)}%</span><input type="range" min="0" max="1" step="0.05" value={settings.soundVolume} onChange={(event) => onSettingsChange({ ...settings, soundVolume: Number(event.target.value) })} /></label>
                <button className="button button-secondary" type="button" onClick={toggleMasterMute}>{settings.muted ? 'Ativar todos os sons' : 'Silenciar tudo'}</button>
                <label className="pause-setting"><span>Qualidade visual</span><select value={settings.quality} onChange={(event) => onSettingsChange({ ...settings, quality: event.target.value as GameSettings['quality'] })}><option value="high">Alta</option><option value="low">Baixa</option></select></label>
                <label className="pause-setting"><span>Movimento reduzido</span><input type="checkbox" checked={settings.reducedMotion} onChange={(event) => onSettingsChange({ ...settings, reducedMotion: event.target.checked })} /></label>
                <button className="button button-secondary" type="button" onClick={() => setPauseSettingsOpen(false)}>Voltar à pausa</button>
              </> : <>
                <button className="button button-primary" type="button" onClick={togglePause}>Continuar</button>
                <button className="button button-secondary" type="button" onClick={restart}>Reiniciar fase</button>
                <button className="button button-secondary" type="button" onClick={() => setPauseSettingsOpen(true)}>Configurações</button>
                <button className="text-button" type="button" onClick={onLeave}>Voltar ao menu</button>
              </>}
            </div>
          </div>
        )}
        {tutorialNotice && <aside className="tutorial-toast" aria-live="polite" aria-labelledby="tutorial-notice-title"><button className="tutorial-toast-close" type="button" aria-label="Fechar explicação" onClick={() => closeTutorialNoticeRef.current()}>×</button><strong id="tutorial-notice-title">{tutorialNotice.label}</strong><span>{tutorialNotice.text}</span></aside>}
        {(import.meta.env.DEV || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && (
          <details className="diagnostics">
            <summary>Diagnóstico</summary>
            <span>{snapshot.stats.collisions} colisões</span><span>{snapshot.stats.tunnelAttempts} tentativas</span><span>{snapshot.stats.tunnelSuccesses} sucessos</span>
            <button type="button" onClick={() => engineRef.current?.addParticles(1)}>Adicionar partícula</button>
            <button type="button" onClick={() => engineRef.current?.setDebugRoll(7)}>Forçar sorteio 7</button>
            <button type="button" onClick={() => engineRef.current?.setDebugRoll(null)}>Desativar sorteio forçado</button>
          </details>
        )}
        {(import.meta.env.DEV || window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') && <button className="diagnostics-test-trigger" type="button" onClick={() => { const engine = engineRef.current; if (!engine) return; engine.lives = 1; engine.releaseAllParticles(); engine.photons.length = 0; engine.neutrinos.length = 0; engine.cascade = null; engine.status = 'playing'; engine.loseParticleSet(); }}>Forçar derrota de teste</button>}
      </div>
      <footer className={`game-controls-hint${scientificCaption ? ' has-caption' : ''}`}>
        {snapshot.status === 'planning' && <button className="button button-primary planning-confirm-button" type="button" disabled={snapshot.planningKind === 'entanglement' && snapshot.entanglementSelectedCount < 2} onClick={() => engineRef.current?.confirmPlan()}>{snapshot.planningKind === 'entanglement' ? 'Confirmar emaranhamento' : 'Confirmar lançamento'}</button>}
        <div className="game-controls-row"><span>Mouse ou toque: mover plataforma</span><span>← → / A D: mover</span><span>Espaço: lançar</span><span>Esc / P: pausar</span></div>
        {scientificCaption && <span className="science-caption">{scientificCaption}</span>}
      </footer>
    </section>
  );
}
