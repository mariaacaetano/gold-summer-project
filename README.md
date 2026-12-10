# Gold Summer Store

Boutique digital de acessórios femininos e atendimento domiciliar pelo Instagram.

## Ambiente local

## Banco local com Docker

O banco `gold_summer` fica em `127.0.0.1:3308`, no projeto Compose `gold-summer-local`. O usuário da aplicação tem acesso somente ao banco da Gold. O volume `gold-summer-local_mysql_data` guarda os dados entre reinícios; as credenciais ficam em `.local/mysql` e `.env.local`, fora do Git. A aplicação continua rodando com `npm run dev` ou `npm start`.

A conexão local usa a chave pública do próprio contêiner para autenticar no MySQL, obtida diretamente pelo Docker. Essa configuração acompanha a URL local; ao mudar de servidor, configure uma nova `DATABASE_URL` com os parâmetros do destino.

O acesso em `/admin` usa um código de seis dígitos enviado exclusivamente para `goldsummerstore@gmail.com`, sem senha do site. O código expira em dez minutos, é de uso único e só funciona no navegador que o solicitou. A conta é criada automaticamente após a primeira confirmação. `admin:create` é um alias de `admin:email`. O catálogo começa vazio para o cadastro pela proprietária.

- `npm run db:up`: inicia o banco já configurado e aguarda ficar pronto.
- `npm run db:stop`: para o banco preservando os dados.
- `npm run db:local`: prepara ou reutiliza a configuração local e aplica migrações pendentes, preservando senhas e a chave existentes.
- `npm run db:backup`: exporta banco e imagens para `backups/gold-summer-*.sql.gz`, com acesso restrito ao usuário local e fora do Git.

Preserve `.local/mysql` e o volume do banco. Remover o volume com `docker compose down -v` apaga os dados locais. A configuração usa [segredos por arquivo do Compose](https://docs.docker.com/compose/how-tos/use-secrets/) e exportação por [mysqldump](https://dev.mysql.com/doc/refman/8.0/en/mysqldump.html).

## Operação

- **Produtos** — Cadastre SKU, nome e categoria. Para publicar, acrescente descrição, valor e fotografia. Os campos de preço do painel usam centavos. Use a ordem das imagens para escolher a foto principal. Um rascunho pode ser conferido pela prévia privada.
- **Conteúdo** — Edite os registros iniciais e adicione seções editoriais. Use posição, visibilidade e exibição na página inicial. Em Canais comerciais, informe primeiro o perfil HTTPS do Instagram e depois o e-mail. Revise os textos institucionais antes de exibi-los.
- **Visitas** — Defina uma taxa gratuita com dois zeros, fixa com valores iguais ou uma faixa com valores distintos. Os horários seguem o fuso de São Paulo. Depois de confirmar uma visita pelo Instagram, cadastre um bloqueio. Use `*` para bloquear um dia inteiro.
- **Acesso** — Um código de recuperação substitui o TOTP em um único login. O comando `npm run admin:recover` troca senha e segredo TOTP, emite novos códigos e revoga sessões.

Execute `npm test` para testes unitários. Instale o Chromium de testes com `npx playwright install chromium` e rode `npm run build` e `npm run test:e2e`. Para o cenário completo, configure um banco local descartável migrado com nome que começa com `gold_test_` e defina `GOLD_E2E_DATABASE_URL` e `TOTP_KEY` no terminal de testes. Os testes criam credenciais, produto e regras de agenda temporários.

Consulte [deploy](DEPLOYMENT.md), [arquitetura](ARCHITECTURE.md) e [aceitação](ACCEPTANCE.md).
