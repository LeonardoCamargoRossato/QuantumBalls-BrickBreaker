import type { PlayerProgress } from '../storage/progress';

interface HomePageProps {
  progress: PlayerProgress;
  onPlay: () => void;
  onContinue: () => void;
  onLevels: () => void;
  onHowTo: () => void;
  onSettings: () => void;
  onAbout: () => void;
  onStrategies: () => void;
  onHardcore: () => void;
}

export function HomePage({ progress, onPlay, onContinue, onLevels, onHowTo, onSettings, onAbout, onStrategies, onHardcore }: HomePageProps) {
  const totalStars = Object.values(progress.stars).reduce((total, stars) => total + stars, 0);

  return (
    <main className="home-page">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow"><span className="status-dot" /> QUANTUM GAMES · ARCADE</p>
          <h1>Quebre blocos.<br /><span>Multiplique possibilidades.</span></h1>
          <p className="hero-description">Uma partícula, uma plataforma e um campo de barreiras. Cada colisão abre um novo caminho — inclusive os improváveis.</p>
          <div className="hero-actions">
            <button className="button button-primary button-large" type="button" onClick={onPlay}>Jogar agora <span aria-hidden="true">↗</span></button>
            <button className="button button-secondary button-large" type="button" onClick={onContinue}>Continuar · fase {String(progress.lastPhase + 1).padStart(2, '0')}</button>
          </div>
          <div className="hero-facts"><span>100 fases · iniciante, intermediário e avançado</span><span>Trilha e efeitos sonoros</span><span>Sem cadastro</span></div>
        </div>
        <div className="hero-visual" aria-label="Ilustração de uma cascata de partículas sobre blocos coloridos">
          <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
          <div className="visual-ball ball-main" /><div className="visual-ball ball-small ball-a" /><div className="visual-ball ball-small ball-b" /><div className="visual-ball ball-small ball-c" />
          <div className="visual-bricks"><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="visual-paddle" />
          <span className="visual-label">estado: superposição*</span>
        </div>
      </section>

      <section className="home-lower">
        <div className="welcome-panel">
          <div><p className="eyebrow">UMA NOVA PARTIDA</p><h2>O campo está esperando.</h2><p>Desvie, rebata e descubra como uma pequena chance pode mudar toda a trajetória.</p></div>
          <button className="round-arrow" type="button" onClick={onPlay} aria-label="Iniciar uma nova partida">↗</button>
        </div>
        <div className="progress-panel">
          <div className="panel-heading"><div><p className="eyebrow">SEU PROGRESSO</p><h2>Uma fase de cada vez</h2></div><button className="text-button" type="button" onClick={onLevels}>Ver fases <span aria-hidden="true">→</span></button></div>
          <div className="progress-stats"><div><strong>{String(progress.unlockedPhase + 1).padStart(2, '0')}<small> / 100</small></strong><span>fase liberada</span></div><div><strong>{totalStars}<small> / 300</small></strong><span>estrelas conquistadas</span></div></div>
          <div className="progress-track" aria-label={`${progress.unlockedPhase + 1} de 100 fases liberadas`}><span style={{ width: `${((progress.unlockedPhase + 1) / 100) * 100}%` }} /></div>
        </div>
      </section>

      <nav className="home-links" aria-label="Informações do jogo">
        <button type="button" onClick={onLevels}>Selecionar fase <span>↗</span></button>
        <button type="button" onClick={onHowTo}>Como jogar <span>↗</span></button>
        <button type="button" onClick={onStrategies}>Estratégias de Batalha <span>↗</span></button>
        <button type="button" onClick={onHardcore}>Modo Hardcore <span>↗</span></button>
        <button type="button" onClick={onSettings}>Configurações <span>↗</span></button>
        <button type="button" onClick={onAbout}>Sobre o jogo <span>↗</span></button>
      </nav>
      <p className="science-note">* A expressão descreve uma metáfora visual do jogo, não um estado quântico medido.</p>
    </main>
  );
}
