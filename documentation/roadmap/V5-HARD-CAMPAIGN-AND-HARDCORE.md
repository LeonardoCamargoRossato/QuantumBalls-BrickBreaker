# V5 — Hard Campaign e Hardcore

## Checkpoints da V5

| Checkpoint | Escopo | Estado nesta revisão |
|---|---|---|
| A | Relógio global | Implementado; 3 s padrão e configuração por fase |
| B | Hard I, fases 71–80 | Implementado; mira com prazo, emaranhamento de uso único e blocos numerados descendentes |
| C | Hard II, fases 81–90 | Implementado; câmaras, portais bidirecionais para partículas e pedras, recarga de 30 ciclos |
| D | Hard III, fases 91–100 | Implementado; bomba atômica, usos/recarga, resistência regional e Boss final |
| E | Hardcore | Implementado; ondas infinitas, pontuação/duração contínuas, histórico local e captura final |

## Regras de progressão

- A campanha contém 100 fases em dez grupos; as sete primeiras preservam a progressão e os identificadores anteriores.
- O Hard está nas fases 71–100. Seus blocos destrutíveis usam resistências numeradas e as pedras descem pelo ritmo definido por seu número; as pedras `M` descem pelo relógio global.
- A fase 100 é o Boss “COLAPSO QUÂNTICO”. O modo Hardcore abre após sua conclusão.
- Hardcore gera ondas sem limite; recordes e capturas são armazenados somente neste navegador/dispositivo.
- O ranking local guarda dez tentativas, ordenadas por pontuação e duração. Não há serviço ou classificação online.

## Testes e assets

`npm run quality:standard` valida tipos, testes unitários, inventário e build. `npm run quality:critical` também roda Playwright e benchmark; CI executa essa validação na PR. O inventário de assets não foi alterado na V5.
