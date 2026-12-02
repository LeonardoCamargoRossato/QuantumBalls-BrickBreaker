import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import levelsData from '../levels/levels.json';
import tutorialData from '../levels/tutorial.json';
import { QuantumBreakoutEngine } from '../engine/QuantumBreakoutEngine.js';
import { drawGame } from '../rendering/drawGame';
import { SoundController } from '../audio/sound';
import type { GameSettings } from '../../storage/progress';

interface GameCanvasProps {
  phase: number;
  initialScore: number;
  initialLives: number;
  tutorial?: boolean;
  settings: GameSettings;
  onSettingsChange: (settings: GameSettings) => void;
  onFinish: (result: { outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string }) => void;
  onLeave: () => void;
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
}

type EngineLevel = {
  id: string; name?: string; layout: string[]; campaignLevel?: number; tutorial?: boolean; boss?: boolean;
  atomLabels?: Record<string, string>; wordLabels?: Record<string, string>; moleculeBonds?: string[][]; scientificCaption?: string; lastBlockChallenge?: boolean;
  movingStones?: { timeToCriticalSeconds: number; stepSeconds?: number; spawnIntervalSeconds?: number; maxActive?: number };
  slitGate?: { row: number; mode: string; openings: number[]; segments?: number[][]; movesWithStones?: boolean; splitCount?: number };
  slitGates?: { row: number; mode: string; openings: number[]; segments?: number[][]; movesWithStones?: boolean; splitCount?: number }[];
};

export function GameCanvas({ phase, initialScore, initialLives, tutorial = false, settings, onSettingsChange, onFinish, onLeave, onTutorialSkip }: GameCanvasProps) {
  const activeLevels: EngineLevel[] = tutorial ? tutorialData as unknown as EngineLevel[] : levelsData as unknown as EngineLevel[];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<QuantumBreakoutEngine | null>(null);
  const soundRef = useRef<SoundController | null>(null);
  const settingsRef = useRef(settings);
  const callbacksRef = useRef({ onFinish, onLeave });
  const keysRef = useRef(new Set<string>());
  const [snapshot, setSnapshot] = useState<Snapshot>({ status: 'ready', score: 0, lives: 1, particles: 1, blocks: 0, phase: tutorial ? 0 : phase + 1, phases: tutorial ? 1 : levelsData.length, stats: { collisions: 0, tunnelAttempts: 0, tunnelSuccesses: 0 }, lastBlockRemaining: null, cascade: { active: false, generation: 0, activeNeutrinos: 0 }, recoveryRemaining: 0 });
  const [tutorialNotice, setTutorialNotice] = useState<{ label: string; text: string } | null>(() => tutorial ? { label: 'CONTROLES', text: 'Deslize para mover a plataforma.' } : null);
  const tutorialNoticeRef = useRef(tutorialNotice);
  const tutorialNoticeQueue = useRef<Array<{ label: string; text: string }>>([]);
  const showTutorialNoticeRef = useRef<(notice: { label: string; text: string }) => void>(() => {});
  const closeTutorialNoticeRef = useRef<() => void>(() => {});
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement) || document.documentElement.classList.contains('game-expanded'));
  const [showMoveHint, setShowMoveHint] = useState(tutorial || phase < 10);

  settingsRef.current = settings;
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
      onEnd: (result) => callbacksRef.current.onFinish(result),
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
        drawGame(context, engine, canvas.clientWidth, canvas.clientHeight, settingsRef.current.reducedMotion);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    const pauseToggle = () => {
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
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement) || document.documentElement.classList.contains('game-expanded'));
    document.addEventListener('fullscreenchange', onFullscreenChange);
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
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('game-expanded', onFullscreenChange);
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
    };
  }, [phase, initialLives, initialScore, tutorial]);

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

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    engineRef.current?.setTarget(event.clientX - rect.left);
    setShowMoveHint(false);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* pointer capture is optional */ }
    soundRef.current?.unlock();
    const rect = event.currentTarget.getBoundingClientRect();
    engineRef.current?.setTarget(event.clientX - rect.left);
    engineRef.current?.launch();
  };

  const togglePause = () => {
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
    if (document.fullscreenElement || root.classList.contains('game-expanded')) {
      if (document.fullscreenElement) void document.exitFullscreen?.();
      root.classList.remove('game-expanded'); setIsFullscreen(false);
    } else if (root.requestFullscreen) {
      void root.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => { root.classList.add('game-expanded'); setIsFullscreen(true); });
    } else { root.classList.add('game-expanded'); setIsFullscreen(true); }
  };

  const toggleMasterMute = () => onSettingsChange({ ...settings, muted: !settings.muted });

  return (
    <section className="game-shell" aria-label="Área de jogo">
      <header className="game-hud">
        <button className="icon-button" type="button" onClick={onLeave} aria-label="Voltar ao menu" title="Menu">⌂</button>
        <div className="hud-metric"><span>{tutorial ? 'TUTORIAL' : 'FASE'}</span><strong>{tutorial ? 'CAFÉ' : String(snapshot.phase).padStart(2, '0')}<small>{tutorial ? '' : ` / ${snapshot.phases}`}</small></strong></div>
        <div className="hud-metric"><span>PONTOS</span><strong>{snapshot.score.toLocaleString('pt-BR')}</strong></div>
        <div className="hud-metric hud-lives"><span>VIDAS</span><strong aria-label={`${snapshot.lives} vidas`}>{'●'.repeat(Math.max(0, snapshot.lives))}<i>{'○'.repeat(Math.max(0, 3 - snapshot.lives))}</i></strong></div>
        <button className="icon-button" type="button" onClick={fullscreen} aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'} title={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}>{isFullscreen ? '↙' : '⛶'}</button>
        <button className="icon-button" type="button" onClick={toggleMasterMute} aria-label={settings.muted ? 'Ativar áudio' : 'Silenciar áudio'} title={settings.muted ? 'Ativar áudio' : 'Silenciar áudio'}>{settings.muted ? '🔇' : '🔊'}</button>
        <button className="icon-button" type="button" onClick={togglePause} aria-label={snapshot.status === 'paused' ? 'Retomar' : 'Pausar'} title={snapshot.status === 'paused' ? 'Retomar' : 'Pausar'}>{snapshot.status === 'paused' ? '▶' : 'Ⅱ'}</button>
      </header>
      <div className="canvas-wrap">
        <canvas ref={canvasRef} className="game-canvas" data-testid="game-canvas" onPointerMove={onPointerMove} onPointerDown={onPointerDown} aria-label="Jogo de quebrar blocos; mova a plataforma com o mouse, toque ou setas" role="application" tabIndex={0} />
        {showMoveHint && <div className="game-move-hint" aria-live="polite">{tutorial && <span className="tutorial-finger" aria-hidden="true">☝</span>}{tutorial ? 'Deslize para mover · mouse ou setas no computador' : '← Deslize para mover →'}</div>}
        {tutorial && <button className="tutorial-skip" type="button" onClick={onTutorialSkip}>Pular tutorial</button>}
        {snapshot.lastBlockRemaining !== null && <div className={`last-block-timer${snapshot.lastBlockRemaining <= 10 ? ' is-critical' : snapshot.lastBlockRemaining <= 20 ? ' is-warning' : ''}`} role="timer" aria-live="off">{String(Math.floor(snapshot.lastBlockRemaining / 60)).padStart(2,'0')}:{String(Math.ceil(snapshot.lastBlockRemaining % 60)).padStart(2,'0')}</div>}
        {snapshot.status === 'paused' && (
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
      <footer className="game-controls-hint"><span>Mouse ou toque: mover plataforma</span><span>← → / A D: mover</span><span>Espaço: lançar</span><span>Esc / P: pausar</span></footer>
    </section>
  );
}
