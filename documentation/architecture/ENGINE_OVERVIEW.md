# Visão da arquitetura do motor

## Ciclo e estado

`QuantumBreakoutEngine` mantém o estado físico fora do React. O canvas avança com `requestAnimationFrame`, limita o delta de quadro a 50 ms e integra a física em passos fixos de 1/120 s. O React recebe snapshots limitados a aproximadamente dez atualizações por segundo para atualizar o HUD.

## Entidades

- Elétrons azuis com raio, velocidade e estado de lançamento; fótons amarelos de uso único e neutrinos cianos com alvo explícito são coleções próprias.
- Plataforma com posição-alvo e largura temporária.
- Blocos destrutíveis separam resistência (`hp`), pontuação (`scoreValue`) e tipo (`blockType`).
- Pedras móveis ocupam linhas de grade descendentes; a animação interpola sua posição física e a grade mantém a célula ocupada.
- Barreiras indestrutíveis com `indestructible`, `tunnelable`, `barrierId` e `thickness`.
- Power-ups que caem e são coletados pela plataforma.
- Efeitos temporários de sucesso de tunelamento, separados das entidades físicas.
- Efeitos quânticos temporizados e cascata de neutrinos limitada por geração, projéteis e duração.
- Atualizações de snapshot do HUD limitadas; a cascata suspende a física convencional e temporizadores competitivos.

## Busca espacial e escala

As fases são grades declarativas. Para cada partícula, o motor consulta as células vizinhas à sua posição em vez de verificar todos os blocos. Partículas não colidem entre si. O pool reutiliza objetos de partícula removidos; o limite configurável começa em 512.

## Tunelamento

`resolveBarrierImpact` é uma regra pura. O motor chama a fonte aleatória somente em uma colisão com barreira elegível enquanto existe uma única partícula ativa. O sucesso reposiciona a partícula do outro lado pela normal de contato, preserva sua velocidade e emite um evento. Um contato posterior é outro sorteio independente.

## Campanha e poderes

`levels.json` declara 70 fases em sete níveis, agrupadas por `globalNumber`, `campaignLevel`, `difficulty` e `specialPowers`. `F` emite quatro fótons que param na primeira colisão; `N` mira alvos próximos distintos em uma cascata com probabilidades por geração. O neutrino atravessa barreiras e pode destruí-las. Essas entidades não entram na lista de elétrons ativos. A persistência usa a mesma chave e mantém IDs, mapas e progresso das fases existentes.

## Responsividade

O motor redimensiona coordenadas do mundo, plataforma, raio e grade conforme a área real do canvas. O canvas usa a área disponível, aplica resolução de tela limitada a 2× em alta qualidade e 1,25× em baixa qualidade, sem esticar uma captura fixa.

## Música e efeitos

A trilha chiptune é uma composição original em estilo barroco sintetizada com oscilador de onda quadrada. Não carrega arquivos ou serviços externos. Música e efeitos possuem chaves e volumes separados; o HUD também oferece silenciamento geral. O primeiro toque/clique libera o `AudioContext` segundo a política de autoplay do navegador. Efeitos de colisão são limitados por intervalo para evitar saturação quando há centenas de partículas.

## Segurança e dependências

O produto é estático. Não há chamadas de rede da aplicação, contas, banco, API ou dados remotos. O som usa osciladores locais da Web Audio API e só toca após uma interação do usuário.


A campanha também declara `slitGate` nas fases 51–60 e prismas `P` nas fases 61–70. A difração é limitada a cinco partículas por passagem e cada mini-partícula tem dano reduzido e duração máxima. Pares do prisma carregam IDs próprios, não se dividem enquanto vinculados e recombinam apenas com a própria parceira quando os halos se sobrepõem.
