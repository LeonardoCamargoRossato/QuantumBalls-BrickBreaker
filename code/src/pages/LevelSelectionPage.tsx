import type { PlayerProgress } from '../storage/progress';

interface LevelSelectionPageProps {
  levels: { id: string; name: string; description: string }[];
  progress: PlayerProgress;
  onSelect: (index: number) => void;
  onBack: () => void;
}

export function LevelSelectionPage({ levels, progress, onSelect, onBack }: LevelSelectionPageProps) {
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">CAMPANHA PRINCIPAL</p><h1>Selecione uma fase</h1>
      <p className="subpage-intro">Conclua uma fase para liberar a próxima. As estrelas e a melhor pontuação ficam salvas neste dispositivo.</p>
      <div className="level-grid">
        {levels.map((level, index) => {
          const unlocked = index <= progress.unlockedPhase;
          const stars = progress.stars[level.id] ?? 0;
          return (
            <button className={`level-card${unlocked ? '' : ' is-locked'}`} type="button" disabled={!unlocked} key={level.id} onClick={() => onSelect(index)} aria-label={unlocked ? `Jogar fase ${index + 1}: ${level.name}` : `Fase ${index + 1} bloqueada`}>
              <span className="level-number">{String(index + 1).padStart(2, '0')}</span><span className="level-lock">{unlocked ? '↗' : '⌑'}</span>
              <strong>{level.name}</strong><small>{level.description}</small>
              <span className="level-stars" aria-label={`${stars} de 3 estrelas`}>{'★'.repeat(stars)}<i>{'☆'.repeat(3 - stars)}</i></span>
              <span className="level-best">Melhor: {(progress.bestScores[level.id] ?? 0).toLocaleString('pt-BR')}</span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
