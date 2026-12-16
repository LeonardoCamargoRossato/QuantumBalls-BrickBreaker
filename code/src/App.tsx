import { useMemo, useState } from 'react';
import levelsData from './game/levels/levels.json';
import { GameCanvas } from './game/components/GameCanvas';
import { HomePage } from './pages/HomePage';
import { LevelSelectionPage } from './pages/LevelSelectionPage';
import { SettingsPage } from './pages/SettingsPage';
import { HowToPage } from './pages/HowToPage';
import { AboutPage } from './pages/AboutPage';
import { BattleStrategiesPage } from './pages/BattleStrategiesPage';
import { HardcorePage } from './pages/HardcorePage';
import { CURRENT_TUTORIAL_VERSION, loadProgress, saveProgress, type PlayerProgress } from './storage/progress';
import { saveHardcoreRecord } from './storage/hardcore';

type View = 'home' | 'levels' | 'settings' | 'how-to' | 'about' | 'strategies' | 'hardcore' | 'game';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [view, setView] = useState<View>('home');
  const [phase, setPhase] = useState(0);
  const [hardcoreActive, setHardcoreActive] = useState(false);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [startingScore, setStartingScore] = useState(0);
  const [startingLives, setStartingLives] = useState(1);
  const [attemptId, setAttemptId] = useState(0);
  const [outcome, setOutcome] = useState<{ outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string; hardcoreWave?: number; hardcoreElapsedSeconds?: number; hardcoreStats?: { collisions: number; tunnelAttempts: number; tunnelSuccesses: number }; finalCapture?: string } | null>(null);
  const levels = useMemo(() => levelsData, []);

  const persist = (next: PlayerProgress) => {
    setProgress(next);
    saveProgress(next);
  };

  const startGame = (index: number, resume = false, score = 0, lives = 1) => {
    setHardcoreActive(false);
    const root = document.documentElement;
    root.classList.add('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
    const selected = Math.max(0, Math.min(levels.length - 1, index));
    setPhase(selected);
    setTutorialActive(false);
    setStartingScore(score);
    setStartingLives(lives);
    setAttemptId((attempt) => attempt + 1);
    setOutcome(null);
    if (!resume) persist({ ...progress, lastPhase: selected });
    setView('game');
  };

  const startTutorial = () => {
    setHardcoreActive(false);
    document.documentElement.classList.add('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
    setTutorialActive(true);
    setAttemptId((attempt) => attempt + 1);
    setPhase(0); setStartingScore(0); setStartingLives(1); setOutcome(null); setView('game');
  };

  const handleFinish = (result: { outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string; hardcoreWave?: number; hardcoreElapsedSeconds?: number; hardcoreStats?: { collisions: number; tunnelAttempts: number; tunnelSuccesses: number }; finalCapture?: string }) => {
    setOutcome(result);
    if (hardcoreActive) {
      saveHardcoreRecord({ score: result.score, waves: result.hardcoreWave ?? 1, elapsedSeconds: result.hardcoreElapsedSeconds ?? 0, collisions: result.hardcoreStats?.collisions ?? 0, tunnelAttempts: result.hardcoreStats?.tunnelAttempts ?? 0, tunnelSuccesses: result.hardcoreStats?.tunnelSuccesses ?? 0, date: new Date().toISOString(), screenshot: result.finalCapture });
      return;
    }
    if (tutorialActive) { if (result.outcome === 'cleared') persist({ ...progress, tutorialSeen: true, tutorialVersion: CURRENT_TUTORIAL_VERSION }); return; }
    const levelId = levels[result.levelIndex].id;
    const cleared = result.outcome === 'cleared';
    const next: PlayerProgress = {
      ...progress,
      unlockedPhase: cleared ? Math.max(progress.unlockedPhase, Math.min(levels.length - 1, result.levelIndex + 1)) : progress.unlockedPhase,
      lastPhase: cleared ? Math.min(levels.length - 1, result.levelIndex + 1) : result.levelIndex,
      bestScores: { ...progress.bestScores, [levelId]: Math.max(progress.bestScores[levelId] ?? 0, result.score) },
      stars: { ...progress.stars, [levelId]: Math.max(progress.stars[levelId] ?? 0, result.stars ?? 0) },
    };
    persist(next);
  };

  const changeSettings = (settings: PlayerProgress['settings']) => persist({ ...progress, settings });
  const toggleFullscreen = () => {
    document.documentElement.classList.toggle('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
  };
  const backHome = () => {
    setOutcome(null); setTutorialActive(false); setHardcoreActive(false); setView('home'); document.documentElement.classList.remove('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
  };
  const openStrategiesFromGame = () => {
    setOutcome(null); setTutorialActive(false); setHardcoreActive(false); setView('strategies'); document.documentElement.classList.remove('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
  };
  const nextPhase = () => {
    if (!outcome || outcome.outcome !== 'cleared' || outcome.levelIndex >= levels.length - 1) return;
    startGame(outcome.levelIndex + 1, true, outcome.score, 1);
  };

  const startHardcore = () => {
    document.documentElement.classList.add('game-expanded');
    window.dispatchEvent(new Event('game-expanded'));
    setHardcoreActive(true); setTutorialActive(false); setPhase(0); setStartingScore(0); setStartingLives(1);
    setAttemptId((attempt) => attempt + 1); setOutcome(null); setView('game');
  };

  if (view === 'game') {
    return (
      <div className="app game-app">
        <GameCanvas key={`${hardcoreActive ? 'hardcore' : tutorialActive ? 'tutorial' : phase}-${attemptId}`} phase={phase} initialScore={startingScore} initialLives={startingLives} tutorial={tutorialActive} hardcore={hardcoreActive} settings={progress.settings} onSettingsChange={changeSettings} onFinish={handleFinish} onLeave={backHome} onOpenStrategies={openStrategiesFromGame} onTutorialSkip={() => { persist({ ...progress, tutorialSeen: true, tutorialVersion: CURRENT_TUTORIAL_VERSION }); startGame(0, true); }} />
        {outcome && (
          <div className="game-overlay result-overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
            <div className="overlay-card">
              <p className="eyebrow">{hardcoreActive ? 'TENTATIVA ENCERRADA' : outcome.outcome === 'cleared' ? 'CAMPO LIMPO' : tutorialActive ? 'TUTORIAL' : 'FIM DE JOGO'}</p>
              <h2 id="result-title">{hardcoreActive ? 'Hardcore encerrado' : outcome.outcome === 'lost' && !tutorialActive ? 'PERDEU!' : tutorialActive ? (outcome.outcome === 'cleared' ? 'Tutorial concluído!' : 'Vamos tentar de novo?') : outcome.outcome === 'cleared' ? (outcome.levelIndex === levels.length - 1 ? 'Campanha concluída!' : 'Fase concluída!') : ''}</h2>
              {outcome.outcome === 'lost' && !tutorialActive && <p className="result-message">{outcome.reason === 'timeout' ? 'Tempo esgotado!' : outcome.reason === 'stone-invasion' ? 'As pedras chegaram à plataforma!' : outcome.reason === 'last-life' ? 'Você perdeu sua última partícula.' : 'Não foi dessa vez.'}</p>}
              <p className="result-score">{outcome.score.toLocaleString('pt-BR')} <small>pontos</small></p>
              {hardcoreActive && <p className="result-message">{outcome.hardcoreWave ?? 1} ondas · {Math.floor((outcome.hardcoreElapsedSeconds ?? 0) / 60)} min {Math.floor((outcome.hardcoreElapsedSeconds ?? 0) % 60)} s</p>}
              {hardcoreActive && outcome.finalCapture && <><img className="hardcore-final-capture" src={outcome.finalCapture} alt="Captura final do campo Hardcore" /><a className="button button-secondary" href={outcome.finalCapture} download="quantum-balls-hardcore-final.jpg">Baixar captura do campo</a></>}
              {outcome.outcome === 'cleared' && <p className="result-stars">{'★'.repeat(outcome.stars ?? 1)}{'☆'.repeat(3 - (outcome.stars ?? 1))}</p>}
              {tutorialActive && outcome.outcome === 'cleared' && <button className="button button-primary" type="button" onClick={() => { setOutcome(null); startGame(0); }}>Começar fase 01 <span aria-hidden="true">→</span></button>}
              {outcome.outcome === 'cleared' && !tutorialActive && outcome.levelIndex < levels.length - 1 && <button className="button button-primary" type="button" onClick={nextPhase}>Próxima fase <span aria-hidden="true">→</span></button>}
              {outcome.outcome === 'lost' && <button className={`button button-primary${tutorialActive || hardcoreActive ? '' : ' retry-button'}`} type="button" onClick={() => tutorialActive ? startTutorial() : hardcoreActive ? startHardcore() : startGame(outcome.levelIndex, true)}>↻ {tutorialActive ? 'Tentar de novo' : hardcoreActive ? 'Tentar Hardcore de novo' : 'TENTAR DE NOVO'}</button>}
              <button className="button button-secondary" type="button" onClick={backHome}>Voltar ao menu</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
      <div className="app">
      <header className="site-header">
        <button className="brand" type="button" onClick={() => setView('home')} aria-label="Quantum Games — início">
          <img src={`${import.meta.env.BASE_URL}assets/branding/QuantumGamesMark.svg`} alt="" /><span><strong>QUANTUM</strong><small>GAMES</small></span>
        </button>
        <nav className="top-nav" aria-label="Navegação principal">
          <button className={view === 'home' ? 'active' : ''} type="button" onClick={() => setView('home')}>Início</button>
          <button className={view === 'levels' ? 'active' : ''} type="button" onClick={() => setView('levels')}>Fases</button>
          <button className={view === 'how-to' ? 'active' : ''} type="button" onClick={() => setView('how-to')}>Como jogar</button>
        </nav>
        <button className="header-locale" type="button" disabled aria-label="Idioma ativo: português do Brasil">🇧🇷 <span>PT-BR</span></button>
      </header>

      {view === 'home' && <HomePage progress={progress} onPlay={() => progress.tutorialVersion >= CURRENT_TUTORIAL_VERSION ? startGame(0) : startTutorial()} onContinue={() => startGame(progress.lastPhase, true)} onLevels={() => setView('levels')} onHowTo={() => setView('how-to')} onSettings={() => setView('settings')} onAbout={() => setView('about')} onStrategies={() => setView('strategies')} onHardcore={() => setView('hardcore')} />}
      {view === 'levels' && <LevelSelectionPage levels={levels} progress={progress} onSelect={(index) => startGame(index)} onTutorial={startTutorial} onBack={backHome} />}
      {view === 'settings' && <SettingsPage settings={progress.settings} onChange={changeSettings} onFullscreen={toggleFullscreen} onBack={backHome} />}
      {view === 'how-to' && <HowToPage onBack={backHome} onTutorial={startTutorial} />}
      {view === 'about' && <AboutPage onBack={backHome} />}
      {view === 'strategies' && <BattleStrategiesPage unlockedPhase={progress.unlockedPhase} onBack={backHome} />}
      {view === 'hardcore' && <HardcorePage unlocked={progress.unlockedPhase >= 99} onStart={startHardcore} onBack={backHome} />}
      {view !== 'home' && <footer className="site-footer"><button type="button" onClick={() => setView('settings')}>Configurações</button><button type="button" onClick={() => setView('about')}>Sobre o jogo</button><span>Quantum Games · Uma abstração lúdica de fenômenos físicos</span></footer>}
    </div>
  );
}
