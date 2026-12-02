# Fases e regras de jogo

As 10 fases são declaradas em `code/src/game/levels/levels.json`. Cada caractere representa uma célula: `.` vazia, `1` um acerto, `2` dois acertos, `3` três acertos, `T` uma barreira indestrutível elegível e `#` uma barreira indestrutível não elegível.

| Fase | Intenção | Mecanismo principal |
|---|---|---|
| 01 | Introdução | controles e colisões |
| 02 | Multiplicação | primeiros blocos resistentes |
| 03 | Geometria | formação simétrica |
| 04 | Barreira | primeiro tunelamento possível |
| 05 | Rotas | corredores e caminhos alternativos |
| 06 | Cascata | alta densidade de alvos |
| 07 | Corredores | passagens estreitas |
| 08 | Dois obstáculos | duas barreiras independentes |
| 09 | Caminhos | três regiões com rotas abertas |
| 10 | Combinação | resistência, obstáculos e densidade |

## Tunelamento probabilístico

Para cada colisão elegível com exatamente uma partícula ativa, uma fonte uniforme gera um inteiro de 1 a 20. `7` atravessa; os outros 19 refletem normalmente. As tentativas são independentes e não garantem sucesso na vigésima colisão. Com duas ou mais partículas, a colisão é clássica e nenhum número é sorteado. Paredes externas e plataforma nunca são elegíveis.

Para sucessos consecutivos sem falha intermediária, a chance de atravessar `n` barreiras é `(1/20)^n`: 5%, 0,25%, 0,0125% e 0,000625% para uma a quatro barreiras.

## Limite e progressão

O limite inicial é 512 partículas simultâneas. O power-up azul adiciona três; o laranja triplica o conjunto até o limite. Outros bônus disponíveis: vida extra e plataforma ampliada por 12 segundos. A fase termina quando os blocos destrutíveis acabam; barreiras permanecem. Nenhuma fase exige tunelamento para limpar seus alvos.

## Abstração

Probabilidade fixa, elegibilidade condicionada a uma partícula e metáfora de partícula são escolhas de game design. Não representam a probabilidade de uma partícula real atravessar uma barreira específica.
