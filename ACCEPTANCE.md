# Aceitação local

## Finalização do carrinho no atendimento — 8 de dezembro de 2026

- Build de produção, TypeScript e verificação de espaços aprovados; 107 testes passaram em MySQL descartável e SMTP local. Quinze cenários Playwright de carrinho, prévia de pedido, publicação, navegação e rotas protegidas aprovados, incluindo computador em 1440 px e celular em 390 px.
- Conferidos ausência de favoritos e redirecionamento da rota antiga; “Finalizar pedido” no painel lateral; retirada gratuita, taxas de R$ 5/R$ 15, faixa de R$ 10 a R$ 15, região gratuita, outra localidade e frete sob consulta. Preços promocionais e atualizados vêm do servidor; itens indisponíveis ou privados não entram na estimativa e rascunhos não são expostos.
- “Próximo passo” abriu o destino configurado em uma página de teste interceptada, com resumo copiado e alternativa manual em falha de permissão. Link compartilhável leva somente seleção e preferências e recalcula o total ao abrir. Nenhum POST ou gravação de pedido pelo fluxo testado, sem campos de dados pessoais ou pagamento. Falha de consulta mantém a sacola e permite tentar novamente.
- Capturas revisadas nos dois tamanhos; sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe na prévia. Produtos e regiões de teste foram criados somente no banco descartável.

## Movimento nas categorias — 8 de dezembro de 2026

- Conferidos no navegador: animação da foto e do nome no hover, retorno ao estado inicial, foco por teclado, navegação do link e ausência de movimento com preferência reduzida. Celular em 390 px sem rolagem horizontal; captura de hover revisada. Verificação de espaços do diff aprovada.

## Texto da fundadora — 8 de dezembro de 2026

- Migração 021 aplicada. Texto completo conferido no navegador em 1440 e 390 px, com os seis parágrafos, os dois destaques e a quebra da assinatura; fotografia e links de LinkedIn/GitHub preservados. Sem rolagem horizontal. TypeScript e verificação de espaços do diff aprovados.

## Calendário público e e-mails de visita — 8 de dezembro de 2026

- Migração 020 conferida em banco descartável e aplicada localmente. Build de produção e TypeScript aprovados; todos os 91 testes passaram com MySQL descartável e SMTP local, incluindo acesso administrativo após reutilização do transportador SMTP.
- Sete cenários Playwright aprovados: solicitação pública em 1440 e 390 px, bloqueio entre seleção e envio, recuperação de cópia parcial, acesso e seleção administrativa, links antigos de visita e calendário administrativo nos dois tamanhos. Calendário público e formulário sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe; capturas revisadas.
- Conferidos calendário/lista sincronizados, teclado, região e taxa reais, peças com promoção, duas mensagens com remetente Gold e Reply-To apropriado, sucesso pendente sem bloqueio automático, limites de envio, concorrência e idempotência no mesmo formulário. Falha da cópia da cliente retomada sem reenviar a cópia já aceita da Gold; horário bloqueado antes do envio rejeitado e calendário atualizado.
- Nome, e-mail e endereço ausentes dos links, do armazenamento local do formulário e do resumo persistido em texto aberto; dados enviados por POST. Mensagens reais de teste não foram enviadas: os envios foram capturados apenas pelo SMTP local. O recebimento real depende de uma solicitação feita pela cliente no ambiente com Gmail configurado.

## Sacola lateral — 8 de dezembro de 2026

- Build de produção, TypeScript e verificação de espaços aprovados; 71 testes unitários passaram, com 11 de autenticação dependentes de ambiente não executados nesta rodada. Doze cenários Playwright de sacola, vitrine, navegação, autenticação e compartilhamento aprovados em banco descartável e SMTP local.
- Sacola conferida em 1440 e 390 px, vazia e com produtos, sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe no painel. Capturas revisadas; abertura pela direita, largura total no celular e movimento reduzido conferidos.
- Verificados abertura pelo cabeçalho e ao adicionar sem mudar a página, foco e Tab/Shift+Tab, Esc, clique externo, X e continuar escolhendo; rolagem de fundo bloqueada. Quantidades de 1 a 99, contador, remoção, limpeza, persistência após recarregar e sincronização entre abas aprovadas.
- Total conferido com promoção, alteração real de preço e itens indisponíveis, removidos ou privados; produtos de rascunho não são expostos. Link copiado contém somente identificadores e quantidades e abre a solicitação com preços atuais. A rota antiga `/sacola` abre o painel sobre o catálogo. Nenhum produto de teste foi cadastrado no banco da proprietária.

## Categorias sem posição — 8 de dezembro de 2026

- Migração 019 conferida em banco descartável, preservando nomes, estados, datas e o vínculo de um produto existente, e aplicada localmente. Build e TypeScript aprovados; 71 testes passaram e 11 de autenticação dependentes de ambiente foram ignorados nesta rodada.
- Dois cenários Playwright passaram em banco descartável: cadastro e edição de categoria sem posição, persistência do estado inativo, ausência de posição nos formulários, resumos e ordenações, padrão A–Z e recuperação de URL antiga com ordenação por posição. Regressões de coleções e ordenação das listas também passaram; categoria conferida em 1440 e 390 px, sem rolagem horizontal no celular.

## Blocos e repetições de visitas — 8 de dezembro de 2026

- Migração 018 validada em banco descartável e aplicada localmente, preservando os horários existentes. Build de produção e TypeScript aprovados; 71 testes passaram, com 11 cenários de autenticação dependentes de ambiente não executados nesta rodada.
- Cinco cenários Playwright passaram em banco descartável: agenda e formulários em 1440 e 390 px, além da regressão de ordenação das listas. Sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe nos componentes verificados. Capturas da agenda revisadas em desktop e celular.
- Verificados seleção múltipla e todos/limpar, horário antigo fora da grade, diário até data inclusiva, dias úteis sem fins de semana, semanal com término, deduplicação de salvamento, bloqueio repetido e integral, remoção da repetição, navegação e persistência da seleção de dia. Disponibilidade pública conferida após bloquear e remover bloqueios; entradas inválidas e sem sessão rejeitadas no servidor.

## Editor de conteúdo — 8 de dezembro de 2026

- TypeScript e verificação de espaços do diff aprovados. Componente renderizado sem acesso ao banco e conferido no navegador em 1440 e 390 px: campo com peso 400, orientação Markdown visível e associada ao campo por `aria-describedby`.

## Fundo fluido do admin — 8 de dezembro de 2026

- TypeScript e verificação de espaços do diff aprovados. Entrada conferida no navegador em 1440 × 1000, 1920 × 1500, 390 × 844 e 320 × 568, sem rolagem horizontal ou erros de JavaScript; título e botão de acesso visíveis.
- Capturas revisadas no computador, painel alto e celular: flores individuais sem faixas de repetição, com menos elementos no celular. Nenhum código de acesso foi solicitado e nenhum cadastro foi alterado.

## Calendário de visitas — 7 de dezembro de 2026

- Build de produção e TypeScript aprovados. Suíte de 66 testes aprovada, seguida de sete testes focados de calendário incluindo o limite do seletor de ano; sete cenários Playwright administrativos passaram em banco descartável.
- Calendário conferido em 1440 px e 390 px, antes de regiões e taxas, sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe no calendário. Capturas revisadas nos dois tamanhos.
- Verificados cadastro de horário especial e semanal, bloqueios parcial e integral, remoção e restauração de disponibilidade também na página pública, navegação entre meses, botão Hoje, teclado e preservação da seleção após recarregar. Cadastros existentes e busca/ordenação da lista completa preservados.

## Ordenação no admin — 7 de dezembro de 2026

- Migração 017 aplicada; build de produção, TypeScript e 60 testes aprovados. Cinco cenários Playwright administrativos passaram em banco descartável, incluindo conferência de layout em desktop e celular.
- Verificados A–Z/Z–A, criação, status, taxa e dia/horário nas listas correspondentes; datas históricas desconhecidas preservadas e colocadas por último. A ordenação e a busca funcionam juntas e a escolha permanece após recarregar e salvar uma edição.
- Produtos testados com 17 registros: ordenação aplicada antes da paginação, manutenção do critério entre páginas, preço promocional considerado e valor não permitido na URL ignorado. Reordenar uma lista preserva os campos em edição; controles de ordenação sem violações A/AA detectadas pelo axe no cenário móvel testado.

## Banho e material — 7 de dezembro de 2026

- Migração 016 aplicada; build de produção e TypeScript aprovados. Três cenários Playwright passaram em banco descartável, incluindo o fluxo administrativo existente e o novo campo.
- As quatro opções foram salvas e conferidas após recarregar, na página pública e na prévia privada. Verificados limpeza do novo cadastro, ausência de informação quando não se aplica, rejeição de valor inválido no servidor e acessibilidade das opções sem violações A/AA detectadas pelo axe.

## Coleções com descrição — 7 de dezembro de 2026

- Migração 015 aplicada. Build de produção e TypeScript aprovados; três cenários Playwright passaram em banco descartável, cobrindo o fluxo administrativo existente e a criação e edição de coleções com descrição.
- Verificados ausência de posição nas coleções, descrição persistida após recarregar, resumo e busca pela descrição, e manutenção do campo de posição das categorias. Os dados de teste ficaram restritos ao banco descartável.

## Redesenho do admin — 7 de dezembro de 2026

- Build de produção, TypeScript e 48 testes aprovados; quatro testes Playwright administrativos passaram usando apenas MySQL descartável e SMTP local.
- Painel e edição de conteúdo conferidos em 1440 px e 390 px, sem rolagem horizontal ou violações WCAG A/AA detectadas pelo axe nos cenários testados. Capturas revisadas para desktop e celular.
- Verificados busca de páginas e regiões, prévia de texto e fotos, conversão de reais para centavos, salvamento de taxa, cadastro de produto, limpeza do formulário após cadastro, publicação, prévia privada e bloqueio de dia inteiro.
- Entrada e navegação de volta à loja conferidas no ambiente local sem solicitar códigos reais. O catálogo da proprietária não recebeu produtos de teste.

## Acesso por código de e-mail — 7 de dezembro de 2026

- Compilação de produção e TypeScript aprovados. 48 testes passaram, incluindo 11 cenários de autenticação com MySQL descartável e SMTP local: destinatário fixo, hashes, uso único, vínculo ao navegador, cinco tentativas, expiração, reenvio, consumo concorrente, limites de envio e falha de entrega.
- Dois testes Playwright administrativos aprovados com SMTP local: código incorreto rejeitado, acesso confirmado, cookie protegido, cadastro e publicação de produto, autorização da mídia e rascunho, seleção e encerramento de sessões; consulta de visita e bloqueio de horário também passaram.
- Nenhuma mensagem real foi enviada pelos testes automatizados. Posteriormente, a configuração privada do Gmail foi concluída e a conexão SMTP com TLS e autenticação foi validada. O admin recarregou a configuração e permanece disponível para a proprietária solicitar o código no próprio navegador; o recebimento real ainda aguarda essa solicitação.

## Banco local com Docker — 7 de dezembro de 2026

Verificado em Linux com Node.js 24.14.0, Docker Compose e MySQL 8.0.46:

- Banco `gold_summer` criado em contêiner próprio, acessível em `127.0.0.1:3308`, com seis migrações aplicadas e catálogo vazio.
- Reinício do contêiner preservou o banco; repetir `db:local` preservou as credenciais e a chave TOTP existentes.
- Backup `db:backup` gerado e restaurado em banco descartável. Uma exportação adicional de teste preservou bytes binários, acentos, emoji e valores em centavos.
- Compilação de produção, verificação TypeScript e 37 testes unitários aprovados. Os 14 testes Playwright passaram com MySQL real, incluindo autenticação com segundo fator e busca de produtos publicados.
- Testes que criam registros executados somente em bancos descartáveis `gold_test_*`, removidos ao final. O banco da proprietária permaneceu com zero produtos e zero contas administrativas após a verificação.
- `admin:create` alcançou o pedido de e-mail administrativo, sem solicitar conexão ou senha do MySQL. A conta será cadastrada pela proprietária no próprio terminal.

## Verificação inicial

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
