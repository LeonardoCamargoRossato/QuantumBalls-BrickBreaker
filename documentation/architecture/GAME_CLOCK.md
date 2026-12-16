# Relógio global de ciclos

## Estado na V5

O relógio global é compartilhado pela campanha, pelos poderes com recarga e pelo modo Hardcore. O intervalo padrão é **3 segundos simulados**, configurável por fase via `clockIntervalSeconds`. A configuração atual mantém o padrão de três segundos em todas as fases.

## Regras

- O relógio acumula o tempo do passo fixo e emite um ou mais ciclos conforme necessário.
- O contador reinicia ao iniciar outra tentativa ou fase; a pontuação de campanha permanece independente.
- Pausa, planejamento de lançamento, cascata isolada do neutrino e cinemática suspendem os ciclos do jogo.
- No planejamento, há um prazo separado de 30 segundos; a confirmação antecipa o lançamento e o fim do prazo o confirma automaticamente.
- O período de dez ciclos da bomba atômica e de 30 ciclos dos portais começa após seu uso.
- A duração total da tentativa Hardcore é medida em separado e inclui planejamento e pausa depois do primeiro lançamento, mas não inclui a tela de preparação anterior ao lançamento.
- Descidas, surgimento de pedras e recargas usam a mesma contagem de ciclos, evitando cronômetros independentes.

## Validação

Os testes unitários verificam o intervalo configurável, reinício por tentativa e avanço apenas durante os estados ativos do relógio. A suíte de campanha também verifica a movimentação e as recargas. As regras de interface e cenário estão em `documentation/game-design/LEVELS_AND_RULES.md`.
