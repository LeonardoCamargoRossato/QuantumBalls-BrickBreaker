# Fases e regras de jogo

A campanha contém 70 fases em sete níveis de dez fases. As fases 01–30 mantêm identificadores, mapas e progresso existentes. Cada célula usa `.` vazia, `1`–`3` resistência legada, `A`–`J` pontuação (10 a 100 pontos), `T` pedra elegível a tunelamento, `#` pedra comum, `M` pedra móvel, `F` bomba de radiação e `N` neutrino letal. Blocos de pontuação separam `scoreValue`, `hp` e `blockType`; especiais e pedras nunca mostram números sobre seus ícones.

| Nível | Fases | Dificuldade | Velocidade | Mecanismo |
|---:|---|---|---:|---|
| 0 | 01–10 | Iniciante | 0,70x | controles e colisões |
| 1 | 11–20 | Iniciante | 0,80x | bomba de radiação |
| 2 | 21–30 | Iniciante | 0,90x | neutrino letal |
| 3 | 31–40 | Intermediário | 1,00x | pontuação e corredores de pedra |
| 4 | 41–50 | Intermediário | 1,10x | pedras móveis, 120–75 s até linha crítica |
| 5 | 51–60 | Intermediário | 1,20x | último bloco em 60 s |

O progresso continua no armazenamento local existente. O nível 6 está reservado. A tela de seleção pagina as fases em grupos de dez, mostra dificuldade e velocidade reais e mantém fases bloqueadas visíveis.

## Poderes quânticos

`F` emite quatro fótons em direções radiais; cada fóton segue em linha reta, remove no máximo um bloco destrutível comum e desaparece ao tocar uma pedra. `N` ativa uma cascata probabilística limitada a 8 gerações, 64 projéteis e 6 segundos. O primeiro alvo próximo tem 50% de chance de destruição integral; cada geração sucessiva reduz a chance pela metade. Alvos da mesma cascata são distintos. Neutrinos atravessam pedras e podem destruí-las com a mesma probabilidade; pedras intermediárias não são atingidas.

Durante a cascata, elétrons, pedras e temporizadores competitivos ficam suspensos. A apresentação usa foco radial e vinheta eficiente em canvas, preservando as trajetórias; não aplica blur pesado. Depois de uma cascata inconclusiva, a partida recupera por três segundos, de 25% até a velocidade normal, enquanto pedras e cronômetro ficam pausados.

## Tunelamento probabilístico

Para cada colisão elegível com exatamente uma partícula ativa, uma fonte uniforme gera um inteiro de 1 a 20. `7` atravessa; os outros 19 refletem normalmente. As tentativas são independentes. Com duas ou mais partículas, a colisão é clássica e nenhum número é sorteado. Paredes externas e plataforma nunca são elegíveis.

## Controles e tempo

A plataforma fica elevada, e o controle aceita arrasto na tela, inclusive abaixo dela; a linha de perda acompanha a plataforma. Nas fases iniciais há uma instrução temporária. As pedras móveis descem em intervalos derivados do tempo configurado por fase e encerram a partida ao atingir a linha crítica. Fases 51–60 iniciam uma contagem de 60 segundos quando resta um bloco destrutível; destruir o último bloco no mesmo passo prioriza a vitória.

O limite inicial é 512 elétrons. O power-up azul adiciona três; o laranja triplica o conjunto até o limite. Tunelamento continua opcional para limpar os alvos. A tela cheia é solicitada ao iniciar uma fase, mantendo o campo vertical; quando indisponível, a interface se expande para a janela.

## Abstração

Probabilidades fixas, níveis de velocidade e metáforas de partículas são escolhas de game design, não previsões da física de sistemas quânticos reais. Controles direcionais opcionais ficam documentados para uma rodada futura, sem implementação nesta versão.


As fases 51–60 introduzem fendas simples e duplas: ao cruzar uma abertura, a partícula se torna cinco mini-partículas com metade do dano e vida limitada. A barreira bloqueia cruzamentos fora das fendas; o desafio de último bloco continua. As fases 61–70 incluem prismas triangulares indestrutíveis. Um contato divide a partícula em um par vinculado de metade da força; halos que se sobrepõem recombinam o par e restauram a força total. Um par perdido deixa a parceira independente com dano reduzido.
