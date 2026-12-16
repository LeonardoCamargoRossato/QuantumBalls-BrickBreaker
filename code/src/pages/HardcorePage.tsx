import { loadHardcoreRecords } from '../storage/hardcore';

interface HardcorePageProps { unlocked: boolean; onStart: () => void; onBack: () => void; }

export function HardcorePage({ unlocked, onStart, onBack }: HardcorePageProps) {
  const records = loadHardcoreRecords();
  return <main className="subpage page-narrow">
    <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
    <p className="eyebrow">MODO LIVRE · SOBREVIVÊNCIA</p><h1>Hardcore</h1>
    <p className="subpage-intro">Sobreviva às ondas de blocos numerados e pedras descendentes. O recorde e o histórico ficam salvos neste dispositivo.</p>
    {unlocked ? <button className="button button-primary" type="button" onClick={onStart}>Iniciar Hardcore</button> : <p className="hardcore-locked" role="status">Conclua a campanha até a fase 100 para liberar este modo.</p>}
    <section className="hardcore-history" aria-labelledby="hardcore-history-title">
      <h2 id="hardcore-history-title">Histórico local</h2>
      {records.length === 0 ? <p>Nenhuma tentativa registrada ainda.</p> : <ol>{records.map((record, index) => <li key={`${record.date}-${index}`}>
        <strong>#{index + 1} · {record.score.toLocaleString('pt-BR')} pontos</strong>
        <span>{record.waves} ondas · {Math.floor(record.elapsedSeconds / 60)} min {Math.floor(record.elapsedSeconds % 60)} s · {record.collisions} colisões · {new Date(record.date).toLocaleString('pt-BR')}</span>
        {index === 0 && record.screenshot && <details><summary>Ver captura do recorde</summary><img src={record.screenshot} alt="Captura do campo ao encerrar a tentativa recordista de Hardcore" /></details>}
      </li>)}</ol>}
    </section>
  </main>;
}
