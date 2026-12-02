# Quantum Balls Brick Breaker — instruções do repositório

- Mantenha código executável em `code/`, workflows em `.github/workflows/`, documentação versionada em `documentation/` e assets públicos em `code/public/assets/`.
- Pastas técnicas personalizadas usam kebab-case; arquivos customizados seguem PascalCase, exceto arquivos reservados de ferramentas e padrões LCR.
- Preserve os dados dos níveis separados do motor. Use IDs estáveis para fases, blocos e barreiras.
- Não introduza autenticação, backend, chamadas remotas, analytics, anúncios ou serviços pagos sem decisão registrada.
- Não inclua conteúdo privado, tokens, credenciais, materiais de terceiros sem licença ou assets externos remotos.
- Novas regras físicas devem ter testes determinísticos com gerador aleatório injetável.
- Classifique alterações Fast Fix, Standard ou Critical conforme risco e impacto. Mudanças no motor, persistência, arquitetura ou CI são Critical e exigem o quality gate integral.
- Não reduza controles nem rode suites históricas sem relação com o diff. Registre comandos, resultados, duração e limitações.
- Antes de alterar assets, preserve os originais aprovados e atualize `documentation/asset-inventory.json`.
- A versão inicial é somente PT-BR; não exponha seletor para um idioma incompleto.
