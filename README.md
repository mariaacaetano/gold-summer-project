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

- **Busca** — A lupa abre a pesquisa de produtos, tipos de peça e catálogos. Os resultados aparecem enquanto a pessoa digita; Enter ou “Pesquisar” abre o catálogo com o mesmo termo. Sem um produto correspondente, a pessoa pode explorar outra categoria ou o catálogo completo. Produtos só aparecem após publicação no banco.
- **Conteúdo** — Edite os registros iniciais e adicione seções editoriais. Use posição, visibilidade e exibição na página inicial. Em Canais comerciais, informe primeiro o perfil HTTPS do Instagram e depois o e-mail. Revise os textos institucionais antes de exibi-los.
- **Entregas** — A página `/entregas`, acessível pelas quatro opções do rodapé, mostra retirada gratuita e taxas locais por bairro. Conforme aprovado pela proprietária, as entregas usam as mesmas regiões ativas e valores cadastrados para visitas. Alterar essas taxas no painel atualiza ambas as páginas. Frete de transportadora/Correios é calculado individualmente por pedido conforme a localidade e o peso da caixa; valores e prazos são consultados pelo Instagram. Pelos Correios, são enviadas somente semijoias; produtos Natura e Avon não são enviados por essa modalidade.
Consulte [deploy](DEPLOYMENT.md), [arquitetura](ARCHITECTURE.md) e [aceitação](ACCEPTANCE.md).
