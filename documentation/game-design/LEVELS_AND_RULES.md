# Fases e regras de jogo

O jogo tem 100 fases em dez níveis, além do tutorial separado `tutorial.json`. IDs das fases anteriores e saves legados permanecem estáveis. `.` é espaço vazio, números e `A`–`K` definem resistência, `T` é concreto elegível a tunelamento, `#` concreto comum, `M` pedra móvel, `F` bomba de radiação e `N` neutrino letal. A pontuação é igual à resistência inicial e só é creditada quando o bloco é destruído. `hp` guarda resistência restante; dano fracionário não é arredondado. Ícones especiais e concreto não exibem números.

| Nível | Fases | Dificuldade | Velocidade | Mecanismo |
|---:|---|---|---:|---|
| 0 | 01–10 | Iniciante | 0,70x | elétrons e multiplicação |
| 1 | 11–20 | Iniciante | 0,80x | bomba de radiação |
| 2 | 21–30 | Iniciante | 0,90x | neutrino letal |
| 3 | 31–40 | Intermediário | 1,00x | resistência e 11 setas direcionais |
| 4 | 41–50 | Intermediário | 1,10x | pedras descendentes (1 a 10) |
| 5 | 51–60 | Intermediário | 1,20x | difração, dupla fenda e Boss |
| 6 | 61–70 | Intermediário | 1,30x | prisma e interferência construtiva |
| 7 | 71–80 | Avançado | 1,40x | lançador, planejamento de 30 s e emaranhamento |
| 8 | 81–90 | Avançado | 1,50x | portais de minhoca e câmaras descendentes |
| 9 | 91–100 | Avançado | 1,60x | bomba atômica; fase 100: COLAPSO QUÂNTICO |

O progresso continua no armazenamento local existente; a migração adiciona `tutorialVersion` sem alterar recordes, estrelas ou desbloqueios. Saves anteriores não contam como conclusão do tutorial atualizado. A tela de seleção pagina os dez grupos de dez. O modo Hardcore infinito libera após concluir a fase 100 e guarda até dez resultados locais com pontuação, ondas, duração, estatísticas e captura final.

## Tutorial, vida e densidade

Na primeira opção “Jogar agora”, o tutorial da cafeína apresenta a molécula C₈H₁₀N₄O₂ em blocos, incluindo quatro blocos de letras C–A–F–É. Um bônus de multiplicação está garantido em um bloco destrutível existente. O jogador pode dispensá-lo; `tutorialVersion` impede repetição automática e a página Como jogar e o botão horizontal do nível 0 permitem reabri-lo. Avisos contextuais são compactos, não pausam a partida e aparecem uma vez por fenômeno e tentativa.

Cada tentativa começa com uma vida. Recompensas por destruir 40% e 75% dos alvos podem adicionar vida, limitadas a três. A pontuação progressiva dos níveis 1, 2 e 3 soma 251, 261 e 212 alvos (inventário V4: 189, 173 e 106); nível 0 mantém os 336 alvos. Níveis 4–6 priorizam obstáculos e novas mecânicas. Fótons e cascatas pendentes são resolvidos antes de descontar a última vida.

## Poderes quânticos

`F` emite quatro fótons em direções radiais; cada fóton segue em linha reta, remove no máximo um bloco destrutível comum e desaparece ao tocar uma pedra. `N` ativa uma cascata probabilística limitada a 8 gerações, 64 projéteis e 6 segundos. O primeiro alvo próximo tem 50% de chance de destruição integral; cada geração sucessiva reduz a chance pela metade. Alvos da mesma cascata são distintos. Neutrinos atravessam pedras e podem destruí-las com a mesma probabilidade; pedras intermediárias não são atingidas.

Durante a cascata, elétrons, pedras e temporizadores competitivos ficam suspensos. A apresentação usa foco radial e vinheta eficiente em canvas, preservando as trajetórias; não aplica blur pesado. Depois de uma cascata inconclusiva, a partida recupera por três segundos, de 25% até a velocidade normal, enquanto pedras e cronômetro ficam pausados.

## Tunelamento e recuperação de trajetórias

Cada pedra elegível mantém um contador de contatos físicos distintos. No décimo contato, a bola atravessa a pedra e o contador volta a zero; qualquer tunelamento probabilístico bem-sucedido também reinicia o contador. A chance existente de 1 em 20 permanece em cada colisão com uma única partícula ativa. A garantia de dez contatos também funciona com várias bolas, em todas as fases da campanha e no Arcade. Quando uma partícula repete um ciclo de colisões com paredes e pedras, a proteção de trajetória redireciona a bola em direção ao interior do campo com componente vertical suficiente para quebrar o corredor de ricochetes. Paredes externas e plataforma nunca são elegíveis para tunelamento.

## Controles e tempo

A plataforma fica em 80% da altura útil, e o controle aceita arrasto na tela, inclusive abaixo dela; a linha de perda acompanha a plataforma. Nas fases iniciais há uma instrução temporária. As pedras móveis descem em intervalos derivados do tempo configurado por fase, animam a cada passo e encerram a partida ao atingir a linha crítica. Novas pedras usam o molde da fase mesmo que todas as pedras iniciais sejam destruídas. Fases 51–60 iniciam uma contagem de 60 segundos quando resta um bloco destrutível; destruir o último bloco no mesmo passo prioriza a vitória.

O limite computacional permanece interno ao motor; nenhum limite de partículas é apresentado na interface pública. O power-up azul adiciona três; o laranja triplica o conjunto até o limite. Tunelamento continua opcional. Exatamente 11 setas leves acompanham a plataforma somente desde a fase 31, com vetores obtidos da mesma função de reflexão usada pelo motor. A tela cheia é solicitada a partir de interação do jogador, mantendo o campo vertical; quando indisponível, a interface se expande para a janela.

## Abstração

Probabilidades fixas, níveis de velocidade e metáforas de partículas são escolhas de game design, não previsões da física de sistemas quânticos reais. Controles direcionais opcionais ficam documentados para uma rodada futura, sem implementação nesta versão.


As fases 51–59 usam barreiras parciais; passagens fora dos segmentos permanecem abertas. Barreiras convencionais têm pelo menos três aberturas e a dupla fenda nas fases 54–56 tem exatamente duas aberturas experimentais. A fase 60 é o único Boss de barreira completa nesta rodada, com três fendas alcançáveis, blocos detectores, radiação, neutrino, dez pedras móveis e cronômetro de 60 segundos para o último bloco. Nas fases 51–60, barreiras móveis e aberturas descem no mesmo passo das pedras. A abertura física considera o raio da partícula e mantém colidíveis as partes sólidas após a difração.

As fases 61–70 combinam dez pedras móveis, surgimento gradual pelo topo, prismas triangulares e portões parciais de difração. Colisões nas três pontas e nas arestas do prisma criam um par de metade da força; halos que se sobrepõem recombinam somente o par correspondente e restauram a força. O contato é rearmado ao sair da forma triangular e ciclos persistentes entre superfícies recebem correção angular pequena e determinística. Um par perdido deixa a parceira independente com dano reduzido. As formações incluem benzeno, água, metano, dióxido de carbono, redes cristalinas, orbitais, padrões de ondas, dupla fenda e interferência, formados por blocos com fórmulas e rótulos moleculares. São metáforas didáticas, não uma simulação de química ou física molecular.

Nas fases 71–80, o canhão fica preso ao centro da plataforma e acompanha o arrasto dentro de um semicírculo de mira. A confirmação do lançamento inicia a partida. Ao ativar o emaranhamento, o campo pausa por até 30 segundos; escolha uma resistência para destacar todos os blocos destrutíveis com o mesmo valor e confirme. Os grupos exibem os marcadores ∞, Ψ e ↔. Quando um elétron atinge um bloco do grupo, sua força é dividida pelo tamanho original do grupo e o dano fracionário é aplicado simultaneamente a todos os integrantes. O poder pode ser usado uma vez por tentativa. Nas fases 81–90, dois portais transportam partículas e pedras numeradas; o par recarrega após 30 ciclos do relógio e as câmaras alteram os corredores disponíveis. Nas fases 91–100, a bomba atômica tem dois usos por fase e recarga de dez ciclos: o centro é destruído, vizinhos ortogonais recebem 50% de dano, diagonais recebem 25% e o restante do campo 10%. Diagonais e o restante só afetam blocos, sem destruir pedras. A fase 100 identifica o confronto como “COLAPSO QUÂNTICO”.

No modo Hardcore, ondas novas são geradas indefinidamente sem zerar pontuação ou duração. Blocos numerados e pedras descem conforme o relógio global. O histórico e o ranking são locais ao navegador/dispositivo; a captura da tela final fica vinculada à tentativa salva.


## Multiplicadores nas fases Hard

Nas fases 71–100, cada mapa possui um bloco fixo com **+3** e outro com **×3**, configurados em `guaranteedPowerups`. Os dois tipos não aparecem em posições aleatórias nas fases Hard; drops aleatórios continuam podendo gerar os outros poderes. No Hardcore inicial, os multiplicadores ficam nas células `2,2` e `2,8`; nas ondas seguintes, ficam fixos em `0,0` (+3) e `0,11` (×3).
