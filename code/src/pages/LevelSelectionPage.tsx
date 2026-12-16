import { useState } from 'react';
import type { PlayerProgress } from '../storage/progress';

interface LevelSelectionPageProps {
  levels: { id: string; name: string; description: string; campaignLevel?: number; difficulty?: string; boss?: boolean }[];
  progress: PlayerProgress;
  onSelect: (index: number) => void;
  onTutorial: () => void;
  onBack: () => void;
}

export function LevelSelectionPage({ levels, progress, onSelect, onTutorial, onBack }: LevelSelectionPageProps) {
  const [campaignLevel, setCampaignLevel] = useState(0);
  const pageLevels = levels.filter((level) => (level.campaignLevel ?? 0) === campaignLevel);
  const levelStart = campaignLevel * 10;
  const difficulty = campaignLevel <= 2 ? 'Iniciante' : campaignLevel <= 6 ? 'Intermediário' : 'Avançado';
  const speeds = [0.7,0.8,0.9,1,1.1,1.2,1.3,1.4,1.5,1.6];
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">CAMPANHA PRINCIPAL · {difficulty.toUpperCase()}</p><h1>Selecione uma fase</h1>
      <div className="campaign-pager" aria-label="Níveis da campanha">
        {campaignLevel > 0 && <button type="button" aria-label="Nível anterior" onClick={() => setCampaignLevel(campaignLevel - 1)}>←</button>}
        <div><strong>Nível {campaignLevel}</strong><span>{difficulty} · Fases {String(levelStart + 1).padStart(2, '0')}–{String(levelStart + 10).padStart(2, '0')}</span><span>Velocidade: {speeds[campaignLevel].toFixed(2).replace('.', ',')}x</span></div>
        {campaignLevel < 9 && <button type="button" aria-label="Próximo nível" onClick={() => setCampaignLevel(campaignLevel + 1)}>→</button>}
      </div>
      <p className="subpage-intro">Conclua uma fase para liberar a próxima. As fases bloqueadas mostram a progressão da campanha. Estrelas e recordes ficam salvos neste dispositivo.</p>
      {campaignLevel === 0 && <button className="tutorial-level-button" type="button" onClick={onTutorial}>TUTORIAL</button>}
      <div className="level-grid">
        {pageLevels.map((level, index) => {
          const globalIndex = levelStart + index;
          const unlocked = globalIndex <= progress.unlockedPhase;
          const stars = progress.stars[level.id] ?? 0;
          return (
            <button className={`level-card${unlocked ? '' : ' is-locked'}${level.boss ? ' boss-level-card' : ''}`} type="button" disabled={!unlocked} key={level.id} onClick={() => onSelect(globalIndex)} aria-label={unlocked ? `Jogar fase ${globalIndex + 1}: ${level.name}` : `Fase ${globalIndex + 1} bloqueada`}>
              <span className="level-number">{String(globalIndex + 1).padStart(2, '0')}</span><span className="level-lock">{unlocked ? '↗' : '⌑'}</span>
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
