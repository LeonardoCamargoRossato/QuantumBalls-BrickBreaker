# V5.2 — Emaranhamento e combos estratégicos

Base preservada: `7674cf2dd6d3ce19b83528483e000172fc381e74` (main, PR #28).
Escopo Standard / RBD-02: regras e interface dos poderes, sem reconstrução do motor,
novas dependências, migração de progresso ou alteração de assets. O gate de navegador
existente também é solicitado pelo marcador RBD-03, sem modificar o workflow.

## Regras implementadas

- `ENTANGLEMENT_BALANCE.damageAmplification = 2` em `balance.js`.
- Dano individual = `2 × força real / sobreviventes`, com quantidade capturada antes
  de processar o evento. Valores fracionários permanecem em ponto flutuante; tolerância
  de 1e-9 somente para reconhecer resistência esgotada por erro de representação.
- Elétrons e fótons usam a mesma rotina. O fóton usa a resistência restante do alvo,
  é consumido uma vez e não cria projéteis recursivos.
- Remoção de integrantes limpa o vínculo do último sobrevivente. Neutrinos mantêm
  destruição independente e suas probabilidades/cascatas.
- Seleção automática por resistência original e ajuste manual com mínimo de dois.
  Uma utilização por tentativa; planejamento de 30 segundos preservado.
- Pulso roxo único por grupo, reutilizado em impactos rápidos para limitar trabalho
  de renderização. Identificação numérica e ícones oficiais preservados.
- Bomba: centro emaranhado elimina o grupo; efeitos indiretos não compartilham dano.
  Blocos numerados perdem 100/50/25/10% da resistência restante por região; pedras
  são destruídas apenas no centro e nos quatro vizinhos ortogonais.
- Prévia antes da confirmação, pausa protegida contra retomada por teclado durante
  seleção/cinemática e animação original integrada ao canvas com recuperação de 2 s.
- Portais movem o mesmo objeto, preservando ID, grupo, resistências, pontos e movimento;
  saída ocupada procura célula livre. Transporte usa a recarga compartilhada de 30 ciclos.

## Evidências determinísticas

`code/tests/unit/entanglement.test.mjs` verifica:

| Caso | Resultado esperado e verificado localmente |
|---|---|
| 2, 5, 10 e 20 integrantes; forças 1, 0,5 e 0,2 | Total 2× a força, sem alterar a partícula |
| 20 integrantes de resistência 1, dez impactos | Dano fracionário acumulado; 20 pontos, sem repetição |
| Neutrinos removem 8 de 10 | Restantes recebem 1 ponto cada para força 1 |
| Um sobrevivente | Vínculo encerrado; dano convencional |
| Fóton, alvo com resistência restante 2 e grupo de 5 | 0,8 por integrante; projétil consumido |
| Centro atômico em grupo de 20 blocos 5 | 20 destruídos, 100 pontos |
| Efeito indireto | 50/25/10% sem ativação coletiva |
| Cinco pedras em cruz | Cinco destruídas, diagonais preservadas |
| Portal em ambos os sentidos | Mesmo objeto/ID/grupo e propriedades; zero pontos no transporte |
| Portal → impacto → centro atômico | Compartilhamento preservado e combo triplo com pontuação única |
| Saída ocupada | Célula livre, sem sobrescrita ou duplicação |

## Validação

- `npm run quality:standard`: aprovado localmente; 77 testes, TypeScript, inventário
  de 15 assets e build de produção. Aproximadamente 4 s neste ambiente.
- `npm run benchmark`: 512 partículas; média 0,105 ms, p95 0,174 ms por frame no Node.
  Não representa FPS de um celular físico.
- Navegador local: `/usr/bin/chromium` existe, mas seu executável interno está ausente.
  A falha de inicialização não é resultado de comportamento do jogo.
- `code/tests/e2e/entanglement.spec.ts`: cenários de 390 e 1280 px para seleção mínima,
  ajuste de integrantes, prévia coletiva, detonação integrada, overflow e erros JS.
  Capturas de seleção/prévia/impacto são guardadas nos artefatos do CI.
- Aprovação remota, merge, deploy e smoke serão identificados pelo PR e execução de
  Actions da entrega. Não interpretar a preparação desses testes como aprovação remota.

Assets e seus caminhos não foram alterados. O padrão de organização foi consultado
no Drive; originais e inventário permanecem na árvore-base do GitHub.
