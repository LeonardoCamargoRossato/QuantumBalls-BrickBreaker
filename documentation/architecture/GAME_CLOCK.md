# Relógio global de ciclos

## Estado do checkpoint

Checkpoint A da V5 — fundação parcial implementada. O relógio global já avança junto com o tempo fixo da simulação e governa geração e descida das pedras existentes. O catálogo progressivo de estratégias e a compatibilidade dos saves com registros até a fase 100 também foram iniciados. Planejamento, interface e recargas dos poderes permanecem pendentes; esta entrega não declara o checkpoint A concluído.

## Regra vigente

- Um ciclo global dura **3 segundos de simulação** (`GAME_CLOCK_INTERVAL_SECONDS` em `code/src/game/engine/GameClock.js`).
- O relógio recebe deltas do passo fixo do motor, acumula a fração restante e pode emitir mais de um ciclo se receber um delta longo.
- O contador reinicia ao iniciar outra tentativa ou fase.
- O relógio não avança quando o motor está pausado, durante a cascata isolada do neutrino ou enquanto uma cinemática suspende a física.
- A V4 já declarava tempo aproximado até a linha crítica por fase. Essa configuração é convertida em ciclos por descida (`round(tempo por linha / 3 s)`) para aproximar o ritmo existente; a geração converte seu intervalo em ciclos inteiros (`ceil(intervalo / 3 s)`). A mesma fonte de ciclo passa a comandar ambos.
- Os contadores de movimento e geração contam ciclos globais; não existem temporizadores independentes por pedra.

## Limites atuais

A cadência de três segundos é um parâmetro provisório de V5. Ainda não existem ciclos de Hardcore, recarga de poderes, pausas estratégicas com prazo próprio ou deslocamento coletivo. Antes de liberar essas funções, o quality gate deve validar o relógio compartilhado em todos os novos estados e preservar o tempo total de tentativa separadamente do tempo de simulação.
