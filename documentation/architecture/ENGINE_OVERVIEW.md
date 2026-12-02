# Visão da arquitetura do motor

## Ciclo e estado

`QuantumBreakoutEngine` mantém o estado físico fora do React. O canvas avança com `requestAnimationFrame`, limita o delta de quadro a 50 ms e integra a física em passos fixos de 1/120 s. O React recebe snapshots limitados a aproximadamente dez atualizações por segundo para atualizar o HUD.

## Entidades

- Elétrons azuis com raio, velocidade e estado de lançamento; fótons amarelos de uso único e neutrinos cianos com alvo explícito são coleções próprias.
- Plataforma com posição-alvo e largura temporária.
- Blocos destrutíveis com pontos de resistência.
- Barreiras indestrutíveis com `indestructible`, `tunnelable`, `barrierId` e `thickness`.
- Power-ups que caem e são coletados pela plataforma.
- Efeitos temporários de sucesso de tunelamento, separados das entidades físicas.
- Efeitos quânticos temporizados e câmera lenta limitada, cancelados ao reiniciar a fase.

## Busca espacial e escala

As fases são grades declarativas. Para cada partícula, o motor consulta as células vizinhas à sua posição em vez de verificar todos os blocos. Partículas não colidem entre si. O pool reutiliza objetos de partícula removidos; o limite configurável começa em 512.

## Tunelamento

`resolveBarrierImpact` é uma regra pura. O motor chama a fonte aleatória somente em uma colisão com barreira elegível enquanto existe uma única partícula ativa. O sucesso reposiciona a partícula do outro lado pela normal de contato, preserva sua velocidade e emite um evento. Um contato posterior é outro sorteio independente.

## Campanha e poderes

`levels.json` declara 30 fases, agrupadas pelos campos `globalNumber`, `campaignLevel`, `difficulty` e `specialPowers`. `F` emite oito fótons que param na primeira colisão; `N` mira no bloco mais próximo e atravessa barreiras. O neutrino faz um sorteio uniforme por ativação e pode destruir integralmente qualquer alvo, inclusive uma pedra. Essas entidades não entram na lista de elétrons ativos. A persistência continua usando a mesma chave e os identificadores das dez fases originais.

## Responsividade

O motor redimensiona coordenadas do mundo, plataforma, raio e grade conforme a área real do canvas. O canvas usa a área disponível, aplica resolução de tela limitada a 2× em alta qualidade e 1,25× em baixa qualidade, sem esticar uma captura fixa.

## Música e efeitos

A trilha chiptune é uma composição original em estilo barroco sintetizada com oscilador de onda quadrada. Não carrega arquivos ou serviços externos. Música e efeitos possuem chaves e volumes separados; o HUD também oferece silenciamento geral. O primeiro toque/clique libera o `AudioContext` segundo a política de autoplay do navegador. Efeitos de colisão são limitados por intervalo para evitar saturação quando há centenas de partículas.

## Segurança e dependências

O produto é estático. Não há chamadas de rede da aplicação, contas, banco, API ou dados remotos. O som usa osciladores locais da Web Audio API e só toca após uma interação do usuário.
