import { useMemo, useState } from 'react';
import levelsData from './game/levels/levels.json';
import { GameCanvas } from './game/components/GameCanvas';
import { HomePage } from './pages/HomePage';
import { LevelSelectionPage } from './pages/LevelSelectionPage';
import { SettingsPage } from './pages/SettingsPage';
import { HowToPage } from './pages/HowToPage';
import { AboutPage } from './pages/AboutPage';
import { CURRENT_TUTORIAL_VERSION, loadProgress, saveProgress, type PlayerProgress } from './storage/progress';

type View = 'home' | 'levels' | 'settings' | 'how-to' | 'about' | 'game';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [view, setView] = useState<View>('home');
  const [phase, setPhase] = useState(0);
  const [tutorialActive, setTutorialActive] = useState(false);
  const [startingScore, setStartingScore] = useState(0);
  const [startingLives, setStartingLives] = useState(1);
  const [attemptId, setAttemptId] = useState(0);
  const [outcome, setOutcome] = useState<{ outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string } | null>(null);
  const levels = useMemo(() => levelsData, []);

  const persist = (next: PlayerProgress) => {
    setProgress(next);
    saveProgress(next);
  };

  const startGame = (index: number, resume = false, score = 0, lives = 1) => {
    const root = document.documentElement;
    if (!document.fullscreenElement) {
      if (root.requestFullscreen) void root.requestFullscreen().catch(() => {
        root.classList.add('game-expanded');
        window.dispatchEvent(new Event('game-expanded'));
      });
      else root.classList.add('game-expanded');
    }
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
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {
      document.documentElement.classList.add('game-expanded');
      window.dispatchEvent(new Event('game-expanded'));
    });
    setTutorialActive(true);
    setAttemptId((attempt) => attempt + 1);
    setPhase(0); setStartingScore(0); setStartingLives(1); setOutcome(null); setView('game');
  };

  const handleFinish = (result: { outcome: 'cleared' | 'lost'; levelIndex: number; score: number; lives: number; stars?: number; reason?: string }) => {
    setOutcome(result);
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
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    else void document.exitFullscreen?.();
  };
  const backHome = () => {
    setOutcome(null); setTutorialActive(false); setView('home'); document.documentElement.classList.remove('game-expanded');
    if (document.fullscreenElement) void document.exitFullscreen?.();
  };
  const nextPhase = () => {
    if (!outcome || outcome.outcome !== 'cleared' || outcome.levelIndex >= levels.length - 1) return;
    startGame(outcome.levelIndex + 1, true, outcome.score, 1);
  };

  if (view === 'game') {
    return (
      <div className="app game-app">
        <GameCanvas key={`${tutorialActive ? 'tutorial' : phase}-${attemptId}`} phase={phase} initialScore={startingScore} initialLives={startingLives} tutorial={tutorialActive} settings={progress.settings} onSettingsChange={changeSettings} onFinish={handleFinish} onLeave={backHome} onTutorialSkip={() => { persist({ ...progress, tutorialSeen: true, tutorialVersion: CURRENT_TUTORIAL_VERSION }); startGame(0, true); }} />
        {outcome && (
          <div className="game-overlay result-overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
            <div className="overlay-card">
              <p className="eyebrow">{outcome.outcome === 'cleared' ? 'CAMPO LIMPO' : tutorialActive ? 'TUTORIAL' : 'FIM DE JOGO'}</p>
              <h2 id="result-title">{outcome.outcome === 'lost' && !tutorialActive ? 'PERDEU!' : tutorialActive ? (outcome.outcome === 'cleared' ? 'Tutorial concluído!' : 'Vamos tentar de novo?') : outcome.outcome === 'cleared' ? (outcome.levelIndex === levels.length - 1 ? 'Campanha concluída!' : 'Fase concluída!') : ''}</h2>
              {outcome.outcome === 'lost' && !tutorialActive && <p className="result-message">{outcome.reason === 'timeout' ? 'Tempo esgotado!' : outcome.reason === 'stone-invasion' ? 'As pedras chegaram à plataforma!' : outcome.reason === 'last-life' ? 'Você perdeu sua última partícula.' : 'Não foi dessa vez.'}</p>}
              <p className="result-score">{outcome.score.toLocaleString('pt-BR')} <small>pontos</small></p>
              {outcome.outcome === 'cleared' && <p className="result-stars">{'★'.repeat(outcome.stars ?? 1)}{'☆'.repeat(3 - (outcome.stars ?? 1))}</p>}
              {tutorialActive && outcome.outcome === 'cleared' && <button className="button button-primary" type="button" onClick={() => { setOutcome(null); startGame(0); }}>Começar fase 01 <span aria-hidden="true">→</span></button>}
              {outcome.outcome === 'cleared' && !tutorialActive && outcome.levelIndex < levels.length - 1 && <button className="button button-primary" type="button" onClick={nextPhase}>Próxima fase <span aria-hidden="true">→</span></button>}
              {outcome.outcome === 'lost' && <button className={`button button-primary${tutorialActive ? '' : ' retry-button'}`} type="button" onClick={() => tutorialActive ? startTutorial() : startGame(outcome.levelIndex, true)}>↻ {tutorialActive ? 'Tentar de novo' : 'TENTAR DE NOVO'}</button>}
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

      {view === 'home' && <HomePage progress={progress} onPlay={() => progress.tutorialVersion >= CURRENT_TUTORIAL_VERSION ? startGame(0) : startTutorial()} onContinue={() => startGame(progress.lastPhase, true)} onLevels={() => setView('levels')} onHowTo={() => setView('how-to')} onSettings={() => setView('settings')} onAbout={() => setView('about')} />}
      {view === 'levels' && <LevelSelectionPage levels={levels} progress={progress} onSelect={(index) => startGame(index)} onTutorial={startTutorial} onBack={backHome} />}
      {view === 'settings' && <SettingsPage settings={progress.settings} onChange={changeSettings} onFullscreen={toggleFullscreen} onBack={backHome} />}
      {view === 'how-to' && <HowToPage onBack={backHome} onTutorial={startTutorial} />}
      {view === 'about' && <AboutPage onBack={backHome} />}
      {view !== 'home' && <footer className="site-footer"><button type="button" onClick={() => setView('settings')}>Configurações</button><button type="button" onClick={() => setView('about')}>Sobre o jogo</button><span>Quantum Games · Uma abstração lúdica de fenômenos físicos</span></footer>}
    </div>
  );
}
