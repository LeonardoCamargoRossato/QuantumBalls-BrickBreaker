# Product Structure Mapping — Quantum Balls Brick Breaker

**Versão:** 4.2 · **Estado:** recuperação de gameplay e consolidação da campanha · **Data:** 2026-12-02

| PSM ID | Área do produto | Interface / módulo | Dados ou recursos | Estado |
|---|---|---|---|---|
| PSM-HOME | Início | `code/src/pages/HomePage.tsx` | `QuantumGamesMark.svg` | Implementado |
| PSM-LEVELS | Seleção de fases | `code/src/pages/LevelSelectionPage.tsx` | `game/levels/levels.json` | Implementado |
| PSM-GAME | Partida | `code/src/game/components/GameCanvas.tsx` | `game/engine/QuantumBreakoutEngine.js` | Implementado |
| PSM-SETTINGS | Configurações | `code/src/pages/SettingsPage.tsx` | `storage/progress.ts` | Implementado |
| PSM-HOWTO | Como jogar | `code/src/pages/HowToPage.tsx` | Conteúdo PT-BR | Implementado |
| PSM-ABOUT | Sobre o jogo | `code/src/pages/AboutPage.tsx` | Conteúdo PT-BR | Implementado |
| PSM-PHYSICS | Física e colisões | `game/physics/frame.js` | regras determinísticas | Implementado |
| PSM-RENDER | Renderização | `game/rendering/drawGame.ts` | Canvas programático | Implementado |
| PSM-AUDIO | Áudio | `game/audio/sound.ts` | Web Audio programático | Implementado |
| PSM-ASSETS | Assets compartilhados | `code/public/assets/branding/` | `asset-inventory.json` | Inventariado |
| PSM-CAMPAIGN | Campanha | `levels.json`, `LevelSelectionPage.tsx` | 100 fases, níveis 0–9; Hardcore em fluxo separado | Implementado |
| PSM-QUANTUM-POWERS | Poderes quânticos | `QuantumBreakoutEngine.js`, `drawGame.ts` | fótons e cascatas com limites determinísticos | Implementado |
| PSM-CHALLENGES | Desafios intermediários | `QuantumBreakoutEngine.js`, `GameCanvas.tsx` | pedras móveis e contagem regressiva | Implementado |
| PSM-DIFFRACTION | Fendas e difração | `levels.json`, `QuantumBreakoutEngine.js`, `drawGame.ts` | Nível 5, fases 51–60 | Implementado |
| PSM-INTERFERENCE | Prisma e recombinação | `levels.json`, `QuantumBreakoutEngine.js`, `drawGame.ts`, `physics/frame.js` | Nível 6, fases 61–70, contato triangular e guarda de trajetórias | Implementado |
| PSM-TUTORIAL | Tutorial Café | `GameCanvas.tsx`, `tutorial.json`, `progress.ts` | Cafeína C₈H₁₀N₄O₂, letras animadas, avisos compactos e versão migrável | Implementado |
| PSM-LIVES | Vidas e recompensas | `QuantumBreakoutEngine.js`, `progress.ts` | 1 inicial, limite 3, marcos de progresso | Implementado |
| PSM-RECOVERY | Derrota e repetição | `App.tsx`, `GameCanvas.tsx`, `QuantumBreakoutEngine.js` | Motivos de derrota, reinício da mesma fase e tentativa isolada | Implementado |

## Rotas e estado

A V1 é uma aplicação de página única sem dependência de roteador. As telas são estados locais do produto; o canvas só é montado durante uma partida. O único arquivo de imagem estática próprio é carregado pelo shell inicial. Blocos, partículas, mensagens e sons são gerados programaticamente.

## Decisões de estabilidade

- `phase-01` a `phase-70` são IDs estáveis; a geometria do nível 0 permanece aprovada e o progresso, recordes e estrelas são preservados durante o enriquecimento declarativo dos níveis seguintes.
- ID de bloco: `<phase-id>-r<row>-c<column>`.
- ID de barreira: `<phase-id>-barrier-r<row>-c<column>`.
- `localStorage` usa a chave versionada `quantum-balls-progress-v1`.
- Nenhuma chamada a serviço externo é necessária durante a partida.
