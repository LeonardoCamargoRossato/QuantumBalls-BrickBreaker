interface HowToPageProps { onBack: () => void; }

export function HowToPage({ onBack }: HowToPageProps) {
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">GUIA RÁPIDO</p><h1>Como jogar</h1>
      <div className="guide-grid">
        <article className="guide-card"><span>01</span><h2>Controle a plataforma</h2><p>Arraste o dedo no celular, mova o mouse ou use ← → e A/D no computador. Mude o ponto de impacto para direcionar a partícula.</p></article>
        <article className="guide-card"><span>02</span><h2>Quebre os blocos</h2><p>Blocos numerados precisam de mais de uma colisão. Limpe todos os blocos destrutíveis para avançar. Barreiras cinzas permanecem no campo.</p></article>
        <article className="guide-card"><span>03</span><h2>Amplie a cascata</h2><p>O bônus azul adiciona três partículas. O laranja triplica o conjunto ativo. O campo comporta até 512 ao mesmo tempo.</p></article>
        <article className="guide-card"><span>04</span><h2>Observe as barreiras ciano</h2><p>Quando há uma única partícula, cada impacto numa barreira marcada tem 1 chance em 20 de atravessá-la. Cada contato é um novo sorteio; não existe sucesso garantido na vigésima tentativa.</p></article>
        <article className="guide-card"><span>05</span><h2>Bomba de radiação · γ</h2><p>Nas fases 11–20, quebre os blocos amarelos para liberar quatro fótons em direções diferentes. Cada fóton destrói no máximo um bloco comum e é bloqueado pelas pedras.</p></article>
        <article className="guide-card"><span>06</span><h2>Neutrino letal · ν</h2><p>A partir do nível 2, o bloco ciano pode iniciar uma cascata: o neutrino original tem 50% de chance de destruir um alvo, e cada nova geração tem metade da chance anterior. Pedras também podem ser destruídas.</p></article>
        <article className="guide-card"><span>07</span><h2>Novos desafios</h2><p>Nas fases 41–50, algumas pedras descem em direção à plataforma. Nas fases 51–60, ao restar um bloco destrutível, há 60 segundos para concluir.</p></article>
      </div>
      <div className="guide-callout"><strong>Uma nota sobre física</strong><p>O tunelamento é uma abstração de jogo: a chance fixa de 5% e a regra de partícula única foram escolhidas para estratégia e desempenho. Não representam a probabilidade física de um sistema quântico real.</p></div>
    </main>
  );
}
