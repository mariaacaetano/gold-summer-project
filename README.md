# Gold Summer Store

Boutique digital de acessórios femininos e atendimento domiciliar pelo Instagram.

## Ambiente local

1. Use Node.js 22 e execute `npm ci`.
2. Se `.env.local` ainda não existir, copie `.env.example` para `.env.local`. A vitrine pode ser visualizada sem banco, com o catálogo vazio.
3. Para usar o banco local com Docker, execute `npm run db:local`: o comando inicia o MySQL, configura `.env.local` e aplica as migrações. Para um banco MySQL/MariaDB externo, configure `DATABASE_URL` em `.env.local`.
4. Execute `npm run db:migrate` e depois `npm run admin:email` no seu terminal privado para configurar o envio dos códigos de acesso. Na conta Google da Gold, ative a verificação em duas etapas e gere uma [senha de app](https://support.google.com/accounts/answer/185833?hl=pt-BR); cole-a somente no terminal com entrada oculta.
5. Execute `npm run dev` e acesse http://localhost:3000. O painel fica em `/admin`.

## Banco local com Docker

O banco `gold_summer` fica em `127.0.0.1:3308`, no projeto Compose `gold-summer-local`. O usuário da aplicação tem acesso somente ao banco da Gold. O volume `gold-summer-local_mysql_data` guarda os dados entre reinícios; as credenciais ficam em `.local/mysql` e `.env.local`, fora do Git. A aplicação continua rodando com `npm run dev` ou `npm start`.

A conexão local usa a chave pública do próprio contêiner para autenticar no MySQL, obtida diretamente pelo Docker. Essa configuração acompanha a URL local; ao mudar de servidor, configure uma nova `DATABASE_URL` com os parâmetros do destino.

```bash
npm run db:local
npm run admin:email
```

O acesso em `/admin` usa um código de seis dígitos enviado exclusivamente para `goldsummerstore@gmail.com`, sem senha do site. O código expira em dez minutos, é de uso único e só funciona no navegador que o solicitou. A conta é criada automaticamente após a primeira confirmação. `admin:create` é um alias de `admin:email`. O catálogo começa vazio para o cadastro pela proprietária.

O configurador grava `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=goldsummerstore@gmail.com` e `SMTP_PASSWORD` em `.env.local` com acesso restrito. A mesma configuração envia os códigos de acesso e as solicitações de visita. A senha de app não deve ser colada em chats nem versionada. Reinicie o site após configurar. Sem SMTP válido, os envios permanecem indisponíveis; não é criada uma sessão administrativa.

- `npm run db:up`: inicia o banco já configurado e aguarda ficar pronto.
- `npm run db:stop`: para o banco preservando os dados.
- `npm run db:local`: prepara ou reutiliza a configuração local e aplica migrações pendentes, preservando senhas e a chave existentes.
- `npm run db:backup`: exporta banco e imagens para `backups/gold-summer-*.sql.gz`, com acesso restrito ao usuário local e fora do Git.

Para levar à hospedagem, importe o SQL em um banco novo, configure a conexão do destino e transfira as configurações SMTP por um canal privado; preserve também a `TOTP_KEY` de instalações antigas, se existir. O dump não contém essa chave. A importação e a publicação no destino serão feitas após a definição da hospedagem. Veja [implantação e restauração](DEPLOYMENT.md).

Preserve `.local/mysql` e o volume do banco. Remover o volume com `docker compose down -v` apaga os dados locais. A configuração usa [segredos por arquivo do Compose](https://docs.docker.com/compose/how-tos/use-secrets/) e exportação por [mysqldump](https://dev.mysql.com/doc/refman/8.0/en/mysqldump.html).

## Operação

O admin tem uma área própria, com navegação lateral no computador e atalhos no celular. O painel mostra totais reais e atalhos para catálogo, páginas, coleções e visitas. Em Produtos, use busca e filtros de categoria, publicação e disponibilidade; o cadastro é dividido em dados da peça, preços, fotografias e exibição. Fotografias selecionadas têm prévia antes de salvar. Categorias, coleções, páginas e regiões contam com busca instantânea. Garantia e cuidados têm prévia do texto formatado. Os formulários indicam alterações não salvas, mostram o resultado do salvamento e limpam os campos de novos cadastros após sucesso.

A sacola abre pela direita, no ícone do cabeçalho ou ao adicionar uma peça, sem sair da página. Ajuste quantidades com +/− e remova itens. Feche pelo X, Esc, clique fora ou “Continuar escolhendo”. A seleção fica salva no navegador e sincroniza entre abas; o total considera somente itens disponíveis, com preços consultados no catálogo. O endereço antigo `/sacola` também abre o painel. Os favoritos foram removidos; seu endereço antigo redireciona ao catálogo.

Em “Finalizar pedido”, confira as peças e escolha retirada gratuita, entrega local por região ou envio com frete sob consulta. A estimativa mostra taxas fixas, faixas ou valores ainda a combinar; os Correios continuam exclusivos para semijoias. “Próximo passo” abre o atendimento da Gold no Instagram em outra aba e tenta copiar o resumo para enviar na conversa. Se necessário, use a opção de cópia manual. Nome, contato, endereço completo, confirmação do pedido e pagamento ficam para o atendimento. Essa etapa do site não cadastra a cliente, não grava um pedido, não reserva peças e não realiza cobranças. O link compartilhável leva apenas seleção e preferência de recebimento, com valores consultados novamente ao abrir.

Na página pública “Gold em sua casa”, a cliente pode escolher pelo calendário ou pela lista de horários. Ela informa nome, e-mail e endereço e pode incluir a sacola. “Enviar solicitação por e-mail” envia uma cópia da Gold à própria Gold e outra à cliente, com data, hora, região, taxa e peças consultadas no banco. O envio fica pendente de confirmação, sem reservar ou bloquear o horário. A Gold pode responder à própria cópia para conversar com a cliente; após confirmar a visita, deve bloquear o horário no admin. Em caso de falha parcial, tentar novamente no mesmo formulário retoma somente a cópia ainda não enviada. Nome, e-mail e endereço não entram nos links nem no armazenamento local do formulário.

As listas de cadastros têm “Ordenar por”, com A–Z/Z–A, criação e critérios específicos (preço e referência de produtos, taxa e cidade de regiões, status, posição de conteúdo ou dia/horário da agenda). A escolha fica na URL e combina com os filtros de busca; a paginação dos produtos preserva a ordenação. Categorias e coleções usam ordem alfabética por padrão, sem posição manual. A migração 017 registra a criação dos novos cadastros; datas históricas desconhecidas ficam em branco e são listadas por último ao ordenar por criação.

- **Busca** — A lupa abre a pesquisa de produtos, tipos de peça e catálogos. Os resultados aparecem enquanto a pessoa digita; Enter ou “Pesquisar” abre o catálogo com o mesmo termo. Sem um produto correspondente, a pessoa pode explorar outra categoria ou o catálogo completo. Produtos só aparecem após publicação no banco.
- **Produtos** — Cadastre SKU, nome e categoria. Para publicar, acrescente descrição, valor e fotografia. Os preços são digitados em reais, como `89,90`, e convertidos para centavos automaticamente. Use a ordem das imagens para escolher a foto principal. Um rascunho pode ser conferido pela prévia privada.
- **Banho e material** — Na seção própria do cadastro, escolha Banho em Ouro 18k, Banho em Prata 925, Banho em Ródio ou Aço Inoxidável. Para produtos de outras linhas ou sem essa informação, use “Não se aplica / não informado”. A escolha é exibida nos detalhes da peça e na prévia privada. O campo livre “Material” continua disponível em mais detalhes para informações complementares.
- **Categorias e coleções** — Nas categorias, cadastre o nome e defina se estão ativas. As coleções também têm descrição, exibida no resumo e incluída na busca. Ambas são listadas por nome, sem posição manual. A migração 019 remove a coluna de posição das categorias preservando os vínculos com produtos.
- **Conteúdo** — Edite os registros iniciais e adicione seções editoriais. Use posição, visibilidade e exibição na página inicial. Em Canais comerciais, informe primeiro o perfil HTTPS do Instagram e depois o e-mail. Revise os textos institucionais antes de exibi-los.
- **Visitas** — A agenda fica acima das regiões e taxas, em calendário mensal. Clique em um dia e selecione os blocos desejados, de 30 em 30 minutos das 07:00 às 21:00. Escolha disponibilizar ou bloquear e, em “Repetir”, defina não repetir, todos os dias, segunda a sexta ou toda semana no mesmo dia. A repetição começa na data selecionada e pode terminar em uma data inclusiva ou continuar sem data final. Clique em salvar para aplicar a seleção. Horários antigos fora da grade também aparecem. Em “Regras e repetições deste dia”, remover um horário repetido o remove de toda a série; para suspender uma disponibilidade apenas em uma data, crie um bloqueio sem repetição. “Bloquear o dia inteiro” fecha todas as disponibilidades da data. As regras também ficam em “Todos os horários cadastrados”, com busca e ordenação. A consulta pública mantém a janela dos próximos 30 dias, priorizando bloqueios no fuso de São Paulo. Depois de confirmar uma visita no atendimento, bloqueie o horário combinado. Nas regiões, preencha as taxas em reais: `0,00` nos dois campos para gratuidade, valores iguais para taxa fixa ou distintos para uma faixa.
- **Entregas** — A página `/entregas`, acessível pelas quatro opções do rodapé, mostra retirada gratuita e taxas locais por bairro. Conforme aprovado pela proprietária, as entregas usam as mesmas regiões ativas e valores cadastrados para visitas. Alterar essas taxas no painel atualiza ambas as páginas. Frete de transportadora/Correios é calculado individualmente por pedido conforme a localidade e o peso da caixa; valores e prazos são consultados pelo Instagram. Pelos Correios, são enviadas somente semijoias; produtos Natura e Avon não são enviados por essa modalidade.
- **Acesso** — O botão “Enviar código de acesso” envia somente para o e-mail fixo da Gold, independente dos canais editáveis da loja. Há até cinco envios a cada quinze minutos, um intervalo de um minuto entre envios e cinco tentativas por código. `npm run admin:recover` revoga as sessões e os códigos pendentes da Gold. Para trocar a senha de app, execute `npm run admin:email` e reinicie o site.

Execute `npm test` para testes unitários. Instale o Chromium de testes com `npx playwright install chromium` e rode `npm run build` e `npm run test:e2e`. Para o cenário completo, configure um banco local descartável migrado com nome que começa com `gold_test_` e defina `GOLD_E2E_DATABASE_URL` no terminal de testes. Os testes de autenticação usam SMTP local, sem enviar mensagens reais, e criam conta, produto e regras de agenda temporários apenas no banco descartável. `npm test` também executa os cenários de código temporário quando essa variável está definida.

Consulte [deploy](DEPLOYMENT.md), [arquitetura](ARCHITECTURE.md) e [aceitação](ACCEPTANCE.md).
