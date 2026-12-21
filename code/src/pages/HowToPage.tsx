interface HowToPageProps { onBack: () => void; onTutorial: () => void; }

export function HowToPage({ onBack, onTutorial }: HowToPageProps) {
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">GUIA RÁPIDO</p><h1>Como jogar</h1>
      <button className="button button-primary button-large" type="button" onClick={onTutorial}>Jogar tutorial · Café</button>
      <div className="guide-grid">
        <article className="guide-card"><span>01</span><h2>Controle a plataforma</h2><p>Arraste o dedo no celular, mova o mouse ou use ← → e A/D no computador. Mude o ponto de impacto para direcionar a partícula.</p></article>
        <article className="guide-card"><span>02</span><h2>Quebre os blocos</h2><p>Blocos numerados precisam de mais de uma colisão. Limpe todos os blocos destrutíveis para avançar. Barreiras cinzas permanecem no campo.</p></article>
        <article className="guide-card"><span>03</span><h2>Amplie a cascata</h2><p>O bônus azul adiciona três partículas. O laranja triplica o conjunto ativo. As partículas são limitadas para manter a partida fluida.</p></article>
        <article className="guide-card"><span>04</span><h2>Observe as barreiras ciano</h2><p>Quando há uma única partícula, cada impacto numa barreira marcada tem 1 chance em 20 de atravessá-la. Cada contato é um novo sorteio; não existe sucesso garantido na vigésima tentativa.</p></article>
        <article className="guide-card"><span>05</span><h2>Bomba de radiação · γ</h2><p>Nas fases 11–20, quebre os blocos amarelos para liberar quatro fótons em direções diferentes. Cada fóton destrói no máximo um bloco comum e é bloqueado pelas pedras.</p></article>
        <article className="guide-card"><span>06</span><h2>Neutrino letal · ν</h2><p>A partir do nível 2, o bloco ciano pode iniciar uma cascata: o neutrino original tem 50% de chance de destruir um alvo, e cada nova geração tem metade da chance anterior. Pedras também podem ser destruídas.</p></article>
        <article className="guide-card"><span>07</span><h2>Difração e dupla fenda</h2><p>Nas fases 51–60, atravesse as aberturas da barreira para dividir a partícula em cinco partículas menores, com dano reduzido e duração limitada. As pedras e o desafio de 60 segundos continuam ativos.</p></article>
        <article className="guide-card"><span>08</span><h2>Prisma e interferência</h2><p>Nas fases 61–70, o prisma divide a partícula em um par entrelaçado. Os halos mostram o vínculo; quando se sobrepõem, elas se recombinam e restauram a força total.</p></article>
        <article className="guide-card"><span>09 · NÍVEL 7</span><h2>Emaranhamento quântico</h2><p>Conecte blocos de mesma resistência. Cada impacto gera o dobro de dano, compartilhado entre os integrantes sobreviventes. Escolha todos ou ajuste um grupo com pelo menos dois. Fótons também compartilham dano; neutrinos destroem apenas seus alvos. Um uso por tentativa.</p></article>
        <article className="guide-card"><span>10 · NÍVEL 8</span><h2>Transporte estratégico</h2><p>Transporte um bloco emaranhado por um Buraco de Minhoca para facilitar os impactos. A mudança de posição preserva o vínculo e as resistências. Você tem três segundos de pausa para posicionar os dois portais.</p></article>
        <article className="guide-card"><span>11 · NÍVEL 9</span><h2>Combo quântico</h2><p>Acerte diretamente um bloco emaranhado com a Bomba Atômica para destruir todo o grupo. Escolha o alvo, veja a prévia roxa e confirme. O centro destrói; blocos ortogonais perdem 50%, diagonais 25% e os demais 10% da resistência restante. Pedras são destruídas apenas no centro e nos quatro vizinhos ortogonais.</p></article>
      </div>
      <div className="guide-callout"><strong>Uma nota sobre física</strong><p>O tunelamento é uma abstração de jogo: a chance fixa de 5% e a regra de partícula única foram escolhidas para estratégia e desempenho. Não representam a probabilidade física de um sistema quântico real.</p></div>
    </main>
  );
}
