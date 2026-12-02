interface AboutPageProps { onBack: () => void; }

export function AboutPage({ onBack }: AboutPageProps) {
  return (
    <main className="subpage page-narrow">
      <button className="back-link" type="button" onClick={onBack}>← Voltar ao início</button>
      <p className="eyebrow">QUANTUM GAMES</p><h1>Sobre o jogo</h1>
      <div className="about-card"><p>Quantum Balls Brick Breaker transforma uma mecânica arcade conhecida em um campo de experimentação visual. O jogo combina colisões clássicas, multiplicação de partículas, progressão de fases e uma regra probabilística de tunelamento.</p><p>As partículas do jogo não interagem entre si na V1. As colisões com blocos, plataforma e paredes são calculadas por um motor próprio com passo fixo e fonte aleatória injetável nos testes.</p><p>O progresso e as configurações são armazenados apenas neste dispositivo. Não há conta, anúncios, analytics ou serviços remotos de jogo.</p></div>
      <div className="about-meta"><span>Versão<strong>V1.0 · PT-BR</strong></span><span>Plataforma<strong>Navegador · Desktop e celular</strong></span><span>Estrutura<strong>Quantum Games</strong></span></div>
    </main>
  );
}
