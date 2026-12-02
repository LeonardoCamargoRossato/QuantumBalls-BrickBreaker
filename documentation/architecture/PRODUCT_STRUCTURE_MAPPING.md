# Product Structure Mapping — Quantum Balls Brick Breaker

**Versão:** 1.0 · **Estado:** inicial · **Data:** 2026-12-01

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

## Rotas e estado

A V1 é uma aplicação de página única sem dependência de roteador. As telas são estados locais do produto; o canvas só é montado durante uma partida. O único arquivo de imagem estática próprio é carregado pelo shell inicial. Blocos, partículas, mensagens e sons são gerados programaticamente.

## Decisões de estabilidade

- `phase-01` a `phase-10` são IDs imutáveis de fase.
- ID de bloco: `<phase-id>-r<row>-c<column>`.
- ID de barreira: `<phase-id>-barrier-r<row>-c<column>`.
- `localStorage` usa a chave versionada `quantum-balls-progress-v1`.
- Nenhuma chamada a serviço externo é necessária durante a partida.
