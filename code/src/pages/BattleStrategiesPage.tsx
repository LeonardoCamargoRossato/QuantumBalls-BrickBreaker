import { isStrategyUnlocked, STRATEGY_CATALOG } from '../game/strategies/strategyCatalog';

interface BattleStrategiesPageProps { unlockedPhase: number; onBack: () => void; }

export function BattleStrategiesPage({ unlockedPhase, onBack }: BattleStrategiesPageProps) {
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">ENCICLOPÉDIA PROGRESSIVA</p><h1>Estratégias de Batalha</h1>
      <p className="subpage-intro">Consulte as regras dos fenômenos já descobertos. As próximas estratégias aparecem conforme a campanha avança.</p>
      <div className="guide-grid battle-strategy-grid">
        {STRATEGY_CATALOG.map((entry) => {
          const unlocked = isStrategyUnlocked(entry, unlockedPhase);
          return (
            <article className={`guide-card battle-strategy-card${unlocked ? '' : ' is-locked'}`} key={entry.id} aria-label={unlocked ? entry.title : `${entry.title}, bloqueada`}>
              <span className="strategy-icon" aria-hidden="true">{unlocked ? entry.icon : '⌑'}</span>
              <p className="eyebrow strategy-level">{unlocked ? entry.level : 'MECÂNICA NÃO DESCOBERTA'}</p>
              <h2>{unlocked ? entry.title : '?????'}</h2>
              {unlocked ? <><p>{entry.summary}</p><p><strong>Regras:</strong> {entry.rules}</p><p><strong>Exemplo:</strong> {entry.example}</p><p><strong>Tática:</strong> {entry.tactic}</p></> : <p>Avance pela campanha para revelar este fenômeno.</p>}
            </article>
          );
        })}
      </div>
    </main>
  );
}
