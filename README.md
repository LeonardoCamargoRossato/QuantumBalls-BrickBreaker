# Quantum Balls Brick Breaker

Jogo arcade 2D do ecossistema Quantum Games. Esta V1 usa colisões clássicas, multiplicação de partículas e uma chance independente de 5% de tunelamento por contato elegível quando há exatamente uma partícula ativa.

## Estrutura

- `code/` contém a aplicação React/TypeScript e o motor Canvas em JavaScript testável isoladamente.
- `documentation/` contém decisões, regras, referências, mapeamento do produto e inventário de assets.
- `.github/workflows/quality-gate.yml` concentra validações e publicação em GitHub Pages.
- `scripts/` contém validação do inventário e benchmark local do motor.

## Executar localmente

Requer Node.js 22.12 ou superior e npm.

```bash
npm install
npm run dev
```

O servidor Vite abre a aplicação na raiz automaticamente; o build de publicação usa o caminho base `/QuantumBalls-BrickBreaker/`.

## Qualidade

```bash
npm test
npm run typecheck
npm run verify:assets
npm run build
```

O perfil Critical também roda o navegador Playwright e o benchmark:

```bash
npm run quality:critical
```

## Controles

- Celular: arraste o dedo horizontalmente na área de jogo.
- Computador: mouse, ←/→ ou A/D.
- Lançar: toque/clique ou Espaço.
- Pausar: botão de pausa, Esc ou P.

As configurações e o progresso são salvos em `localStorage` no dispositivo. A música é uma melodia chiptune original gerada localmente com Web Audio; efeitos, música e silenciamento geral têm controles independentes. O navegador inicia o áudio após a primeira interação com a partida. Não existe conta nem serviço remoto de jogo.

## Tunelamento no jogo

Só barreiras com `tunnelable: true` participam. Com uma partícula ativa, cada novo contato sorteia um inteiro de 1 a 20; o resultado 7 atravessa a barreira. Com duas ou mais partículas, o contato reflete sem sorteio. A barreira nunca é destruída. A mecânica é uma abstração de game design, não uma simulação científica.

## Licença do código

O repositório não declara licença geral para o código próprio nesta versão. A existência de acesso público ao GitHub não concede automaticamente permissão de reutilização. Os trechos adaptados de terceiros e suas licenças estão identificados em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
