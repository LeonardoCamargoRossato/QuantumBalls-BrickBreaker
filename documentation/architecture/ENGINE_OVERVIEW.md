# Visão da arquitetura do motor

## Ciclo e estado

`QuantumBreakoutEngine` mantém o estado físico fora do React. O canvas avança com `requestAnimationFrame`, limita o delta de quadro a 50 ms e integra a física em passos fixos de 1/120 s. O `GameClock` acumula o tempo desses passos e emite ciclos globais de três segundos para descida e geração de pedras, sem temporizadores por pedra. O React recebe snapshots limitados a aproximadamente dez atualizações por segundo para atualizar o HUD. A cadência global é provisória e está documentada em [GAME_CLOCK.md](GAME_CLOCK.md).

## Entidades

- Elétrons azuis com raio, velocidade e estado de lançamento; fótons amarelos de uso único e neutrinos cianos com alvo explícito são coleções próprias.
- Plataforma com posição-alvo e largura temporária.
- Blocos destrutíveis separam resistência (`hp`), pontuação (`scoreValue`) e tipo (`blockType`).
- Pedras móveis ocupam linhas de grade descendentes; a animação interpola sua posição física e a grade mantém a célula ocupada.
- Barreiras indestrutíveis com `indestructible`, `tunnelable`, `barrierId` e `thickness`.
- Power-ups que caem e são coletados pela plataforma.
- Efeitos temporários de sucesso de tunelamento, separados das entidades físicas.
- Efeitos quânticos temporizados e cascata de neutrinos limitada por geração, projéteis e duração.
- Pedras móveis por grupo sincronizado; novas pedras surgem no topo em intervalo configurado, até o limite da fase.
- Portões de difração declaram segmentos, aberturas, linha atual e se acompanham o passo das pedras.
- Mensagens didáticas são eventos deduplicados por chave e por tentativa no tutorial; letras da cafeína e de moléculas também geram efeitos flutuantes.
- Prismas usam contato círculo-triângulo alinhado à arte. Um contato gera duas metades vinculadas; o contato fica bloqueado até a partícula sair da área física do prisma.
- Um histórico por partícula detecta pares de superfícies repetidos e aplica uma pequena correção angular determinística após ciclos persistentes.
- Atualizações de snapshot do HUD limitadas; a cascata suspende a física convencional e temporizadores competitivos.

## Busca espacial e escala

As fases são grades declarativas. Para cada partícula, o motor consulta as células vizinhas à sua posição em vez de verificar todos os blocos. Partículas não colidem entre si. O pool reutiliza objetos de partícula removidos; o limite configurável começa em 512.

## Tunelamento

`resolveBarrierImpact` é uma regra pura. O motor chama a fonte aleatória somente em uma colisão com barreira elegível enquanto existe uma única partícula ativa. O sucesso reposiciona a partícula do outro lado pela normal de contato, preserva sua velocidade e emite um evento. Um contato posterior é outro sorteio independente.

## Campanha e poderes

`levels.json` declara 100 fases em dez níveis; `tutorial.json` mantém a aula da cafeína fora da campanha. Resistência inicial também é a pontuação creditada na destruição. `F` emite quatro fótons que param na primeira colisão; `N` mira alvos próximos distintos em uma cascata com probabilidades por geração. O neutrino atravessa barreiras e pode destruí-las. Essas entidades não entram na lista de elétrons ativos. As fases 71–100 acrescentam planejamento, poderes de fase e blocos numerados descendentes; o modo Hardcore gera ondas sem limite. Saves da campanha mantêm a chave, recordes e desbloqueios anteriores; o ranking Hardcore usa uma chave local separada.

## Responsividade

O motor redimensiona coordenadas do mundo, plataforma, raio e grade conforme a área real do canvas. A plataforma fica a 80% da altura útil e a linha crítica e a captura de poderes usam sua posição. O canvas usa a área disponível, aplica resolução de tela limitada a 2× em alta qualidade e 1,25× em baixa qualidade, sem esticar uma captura fixa.

## Música e efeitos

A trilha chiptune é uma composição original em estilo barroco sintetizada com oscilador de onda quadrada. Não carrega arquivos ou serviços externos. Música e efeitos possuem chaves e volumes separados; o HUD também oferece silenciamento geral. O primeiro toque/clique libera o `AudioContext` segundo a política de autoplay do navegador. Efeitos de colisão são limitados por intervalo para evitar saturação quando há centenas de partículas.

## Segurança e dependências

O produto é estático. Não há chamadas de rede da aplicação, contas, banco, API ou dados remotos. O som usa osciladores locais da Web Audio API e só toca após uma interação do usuário.


Fases 51–59 usam segmentos parciais e fendas acessíveis; a fase 60 é a única barreira completa. A difração distribui igualmente o dano entre cinco mini-partículas. Barreiras móveis usam o mesmo evento de deslocamento das pedras. Fases 61–70 combinam prismas triangulares e portões parciais. Um par perdido deixa a parceira independente com dano reduzido. Desde a fase 31, os 11 vetores desenhados na plataforma vêm da mesma função de ressalto que move a partícula.
