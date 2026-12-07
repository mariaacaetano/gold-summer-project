# Gold Summer Store

Boutique digital de acessórios femininos e atendimento domiciliar pelo Instagram.

## Ambiente local

1. Use Node.js 22 e execute `npm ci`.
2. Copie `.env.example` para `.env.local`. A vitrine pode ser visualizada sem banco, com o catálogo vazio.
3. Para testar a operação completa, crie um banco MySQL/MariaDB dedicado com padrão `utf8mb4` e configure `DATABASE_URL`. Gere uma chave com `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` e guarde-a em `TOTP_KEY`.
4. Execute `npm run db:migrate` e depois `npm run admin:create` em terminal privado. Cadastre o segredo no autenticador e valide um código de seis dígitos. Guarde os códigos de recuperação offline.
5. Execute `npm run dev` e acesse http://localhost:3000. O painel fica em `/admin`.

## Operação

- **Produtos** — Cadastre SKU, nome e categoria. Para publicar, acrescente descrição, valor e fotografia. Os campos de preço do painel usam centavos. Use a ordem das imagens para escolher a foto principal. Um rascunho pode ser conferido pela prévia privada.
- **Conteúdo** — Edite os registros iniciais e adicione seções editoriais. Use posição, visibilidade e exibição na página inicial. Em Canais comerciais, informe primeiro o perfil HTTPS do Instagram e depois o e-mail. Revise os textos institucionais antes de exibi-los.
- **Visitas** — Defina uma taxa gratuita com dois zeros, fixa com valores iguais ou uma faixa com valores distintos. Os horários seguem o fuso de São Paulo. Depois de confirmar uma visita pelo Instagram, cadastre um bloqueio. Use `*` para bloquear um dia inteiro.
- **Acesso** — Um código de recuperação substitui o TOTP em um único login. O comando `npm run admin:recover` troca senha e segredo TOTP, emite novos códigos e revoga sessões.

Execute `npm test` para testes unitários. Instale o Chromium de testes com `npx playwright install chromium` e rode `npm run build` e `npm run test:e2e`. Para o cenário completo, configure um banco local descartável migrado com nome que começa com `gold_test_` e defina `GOLD_E2E_DATABASE_URL` e `TOTP_KEY` no terminal de testes. Os testes criam credenciais, produto e regras de agenda temporários.

Consulte [deploy](DEPLOYMENT.md), [arquitetura](ARCHITECTURE.md) e [aceitação](ACCEPTANCE.md).
