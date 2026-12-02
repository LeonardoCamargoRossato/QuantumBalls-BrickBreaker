# Product Structure Mapping — Quantum Balls Brick Breaker

**Versão:** 3.0 · **Estado:** campanha expandida · **Data:** 2026-12-02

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
| PSM-CAMPAIGN | Campanha | `levels.json`, `LevelSelectionPage.tsx` | 60 fases, níveis 0–5 | Implementado |
| PSM-QUANTUM-POWERS | Poderes quânticos | `QuantumBreakoutEngine.js`, `drawGame.ts` | fótons e cascatas com limites determinísticos | Implementado |
| PSM-CHALLENGES | Desafios intermediários | `QuantumBreakoutEngine.js`, `GameCanvas.tsx` | pedras móveis e contagem regressiva | Implementado |

## Rotas e estado

A V1 é uma aplicação de página única sem dependência de roteador. As telas são estados locais do produto; o canvas só é montado durante uma partida. O único arquivo de imagem estática próprio é carregado pelo shell inicial. Blocos, partículas, mensagens e sons são gerados programaticamente.

## Decisões de estabilidade

- `phase-01` a `phase-60` são IDs estáveis; IDs, mapas e progresso das fases existentes são preservados.
- ID de bloco: `<phase-id>-r<row>-c<column>`.
- ID de barreira: `<phase-id>-barrier-r<row>-c<column>`.
- `localStorage` usa a chave versionada `quantum-balls-progress-v1`.
- Nenhuma chamada a serviço externo é necessária durante a partida.
