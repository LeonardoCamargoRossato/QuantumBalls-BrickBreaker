# Quality Gate e risco proporcional

## Perfil e RBD

Este primeiro motor é **Critical / RBD-03**: introduz física, tunelamento, persistência, arquitetura e CI. O gate Critical cobre checagens de tipos, testes unitários, inventário de assets, build, navegador automatizado e benchmark de 512 partículas.

Para mudanças posteriores:

- **Fast Fix:** texto, cor ou dimensão isolada; typecheck/build e validações diretamente aplicáveis.
- **Standard:** páginas, fase ou power-up localizado; typecheck, unidade, assets e build.
- **Critical:** física, arquitetura, persistência, CI ou dependência relevante; suite completa e evidências.

O workflow central é `.github/workflows/quality-gate.yml`. Pull requests e atualização de `main` compartilham uma única execução por ref, com cancelamento seguro de jobs obsoletos. A publicação usa o build aprovado pelo mesmo job. O perfil pode ser solicitado por `workflow_dispatch`; smoke de Pages é somente leitura.

## Testes

- Unitários: regras físicas, probabilidade, barreiras, multiplicação e fases, usando fonte aleatória determinística.
- Navegador: Home, partida, pause/resume, seleção, configurações locais (incluindo música e silenciamento) e área mobile.
- Desempenho: benchmark local com 512 objetos ativos em movimento e reflexões nas paredes, em Node; não é medição de FPS em navegador/dispositivo nem teste de carga do site publicado.
- Segurança: os testes não acessam produção nem serviços externos; a aplicação não possui endpoints remotos.

## Evidência local desta revisão

- Quality Standard: `npm run quality:standard` aprovado — TypeScript, 18 testes unitários, inventário de assets e build de produção.
- Dependências: `npm audit --audit-level=high` aprovado — zero vulnerabilidades.
- Critical: `npm run benchmark` executado com 512 partículas — média 0,032 ms, p95 0,059 ms por frame na máquina local; não interpretar como FPS do navegador.
- Playwright: quatro cenários foram preparados. A execução local está pendente porque o CDN de Chromium respondeu HTTP 403; a instalação do pacote npm funcionou.
- CI/Pages: workflow e build de produção preparados, ainda não executados no GitHub.

## Limitações atuais

Os 23 screenshots de referência não estavam anexados ao workspace; a direção visual foi implementada com base na descrição do prompt. Nenhum dispositivo físico está disponível no CI; testes mobile usam viewport emulada. FPS varia por equipamento; o benchmark informa as medidas da máquina de execução.
