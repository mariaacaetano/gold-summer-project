# Aceitação local

## Banco local com Docker — 7 de dezembro de 2026

Verificado em Linux com Node.js 24.14.0, Docker Compose e MySQL 8.0.46:

- Banco `gold_summer` criado em contêiner próprio, acessível em `127.0.0.1:3308`, com seis migrações aplicadas e catálogo vazio.
- Reinício do contêiner preservou o banco; repetir `db:local` preservou as credenciais e a chave TOTP existentes.
- Backup `db:backup` gerado e restaurado em banco descartável. Uma exportação adicional de teste preservou bytes binários, acentos, emoji e valores em centavos.
- Compilação de produção, verificação TypeScript e 37 testes unitários aprovados. Os 14 testes Playwright passaram com MySQL real, incluindo autenticação com segundo fator e busca de produtos publicados.
- Testes que criam registros executados somente em bancos descartáveis `gold_test_*`, removidos ao final. O banco da proprietária permaneceu com zero produtos e zero contas administrativas após a verificação.
- `admin:create` alcançou o pedido de e-mail administrativo, sem solicitar conexão ou senha do MySQL. A conta será cadastrada pela proprietária no próprio terminal.

Verificação executada em 6 de dezembro de 2026, no Windows com Node.js 22, Chromium e MariaDB 11.8 em instância isolada no WSL.

| Área | Resultado | Arquivos |
| --- | --- | --- |
| Fundação e compilação | Build Next.js de produção aprovado. Repositório Git local inicializado. | `package-lock.json`, `next.config.ts`, `tsconfig.json` |
| Identidade e responsividade | Landing editorial conferida em 390 × 900 e 1440 × 900. Sem transbordamento horizontal e zero violações detectadas pelo axe nas páginas iniciais testadas. O menu ilustrado abre pelo controle do cabeçalho e fecha com Escape. | `app/page.tsx`, `app/editorial.css`, `public/editorial/` |
| Vitrine e catálogo | Testes verificam pesquisa por SKU, filtros combinados, preço promocional, disponibilidade e acesso direto a produtos. Catálogo inicial vazio. | `app/catalogo/`, `app/produto/`, `lib/catalog.ts` |
| Seleção e visita | Testes verificam favoritos, persistência da sacola, alteração de quantidade, total e abertura do link em outro contexto de navegador. Visita sem produtos, faixa de taxa e bloqueio de horário foram conferidos. | `components/selection.tsx`, `components/visit.tsx`, `app/solicitacao/` |
| Banco | Migrações 001 a 004 aplicadas. A segunda execução reconheceu as quatro como já aplicadas. | `db/`, `scripts/setup.ts` |
| Gold Admin e segurança | Teste confirma rejeição de segundo fator incorreto, TOTP válido, recuperação de uso único, revogação, upload inválido rejeitado, upload WebP aceito, prévia privada e publicação. O teste verifica acesso anônimo negado ao rascunho e à imagem antes da publicação. | `app/admin/`, `lib/auth.ts`, `lib/credentials.ts`, `proxy.ts` |
| Testes e dependências | 15 testes unitários e 5 testes Playwright aprovados com banco real. `npm audit` retornou zero vulnerabilidades conhecidas na execução. | `tests/`, `playwright.config.ts`, `vitest.config.ts` |
| Preparação para produção | Documentação de configuração, migração, chaves, mídia, backup e restauração criada. Compatibilidade documental com Node.js 22, Next.js e MySQL da Hostinger. | `README.md`, `DEPLOYMENT.md`, `SECURITY.md`, `ARCHITECTURE.md`, `.env.example` |

## Verificações pendentes

- Conta Hostinger Business/Unlimited, domínio, proxy HTTPS e cookies Secure, provisionamento administrativo no destino, versão do banco, limites de upload e reconexão após reimplantação.
- Backup e restauração a partir de um dump real da hospedagem. O teste local verificou migrações e uso do banco durante a execução.
- Teste em aparelho físico intermediário, medição em rede real e avaliação assistiva manual. O axe automatizado cobre apenas os cenários de página inicial executados.
- Revisão do conteúdo jurídico e de privacidade. A história, a biografia, a fotografia oficial da fundadora, os cuidados, os produtos e os horários reais aguardam a proprietária.
- Publicação e envio a repositório remoto dependem de autorização. A aplicação foi trabalhada localmente.
