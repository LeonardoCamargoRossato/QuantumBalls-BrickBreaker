# ADR-001 — Motor Canvas determinístico

- **Estado:** aceito para V1
- **Data:** 2026-12-01
- **Risco:** Critical / RBD-03 (motor, física, arquitetura e testes iniciais)

## Contexto

O escopo combina centenas de partículas, barreiras individualmente elegíveis para tunelamento, sorteio injetável, passo fixo e testes sem navegador ou serviços externos. A referência Neon Breakout atual usa Phaser 4.2 e sua física Arcade para um breakout convencional. O prompt menciona Phaser 3 como preferência, não uma obrigação.

## Decisão

Usar React e TypeScript para a interface, Canvas 2D para renderização e um motor físico pequeno, próprio e determinístico em `QuantumBreakoutEngine.js`. Adaptar dois algoritmos localizados do jogo Neon Breakout: delta máximo de 50 ms e ângulo de retorno dependente do ponto de impacto. Reescrever o restante para grade de colisão, sorteio controlado e pool.

## Consequências

- Regras críticas podem ser testadas com Node e gerador determinístico, sem inicializar um mundo de física de terceiros.
- Não é preciso adicionar Phaser ou outro motor físico ao bundle.
- O motor fica sob responsabilidade deste projeto; novas colisões exigem testes próprios.
- A decisão não afirma equivalência com um simulador científico.

## Alternativas consideradas

- Phaser Arcade: base consolidada e usada pela referência, mas seu callback de colisão não resolve diretamente a regra de travessia e a sequência independente de barreiras deste projeto. Sua inclusão seria uma camada adicional para renderização que não é necessária ao motor mínimo.
- Phaser 3: divergiria da versão 4.2 usada atualmente pela referência e não traria benefício comprovado para as regras especiais desta V1.

## Evidência

Referência examinada: `TMHSDigital/GH-Arcade`, commit `ea7ae135c41782b0c67ab928b96c774f89d045e1`. A licença MIT efetiva foi conferida no arquivo `LICENSE` desse commit.
