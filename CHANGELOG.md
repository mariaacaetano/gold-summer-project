# Histórico

## Compilação na Hostinger

- `npm run build` passa a executar Webpack e o carregamento nativo de `next.config.ts`, permitindo manter o comando simples aceito pelo painel da Hostinger.
- Ajuste restrito à compilação, preservando a versão do Next.js e as funcionalidades do site.
- Compilação e 12 cenários de navegação aprovados em cópia isolada com Node.js 22.24.0 e SWC em WASM forçado, incluindo busca e filtros no computador e no celular. A implantação real na Hostinger ainda precisa ser reexecutada.

## Carrinho e finalização no atendimento

- Favoritos removidos do cabeçalho, dos produtos e das mensagens da loja. O endereço antigo `/favoritos` redireciona ao catálogo.
- “Finalizar pedido” na sacola abre `/finalizar-pedido`, com peças, valores atuais, retirada gratuita, taxas locais por região e frete sob consulta. Peças indisponíveis não compõem a estimativa e regiões desconhecidas não recebem taxa zero.
- “Próximo passo” abre o Instagram da Gold e tenta copiar o resumo para a cliente enviar na conversa, com alternativa de cópia manual. A página explica que confirmação, entrega/retirada e pagamento são combinados no atendimento; o site não cria compras, cobra ou reserva peças e não pede dados pessoais ou de pagamento nessa etapa.
- A prévia compartilhável contém somente identificadores, quantidades e preferências de recebimento. Seus valores são consultados novamente no servidor ao abrir.

## Movimento nas categorias da home

- Fotos ganham elevação de 10 px, zoom, inclinação alternada e sombra ao passar o mouse; os nomes acompanham com movimento e destaque.
- Mesmo feedback ao navegar pelo teclado ou pressionar no celular, sem depender da classificação do ponteiro principal. Com movimento reduzido, há somente uma elevação discreta e imediata, sem zoom, inclinação ou transição.

## Novo texto da fundadora

- Migração 021 substitui a apresentação da Maria pelo texto enviado pela proprietária, mantendo os parágrafos, os dois destaques e a assinatura em duas linhas.
- Página e prévia administrativa usam a formatação Markdown existente também para destaques dentro dos parágrafos.

## Calendário público e solicitações de visita por e-mail

- “Gold em sua casa” oferece calendário mensal com os horários dos próximos 30 dias e uma lista alternativa sincronizada. Formulário reúne nome, e-mail, endereço, região e inclusão opcional da sacola, com resumo da taxa e do horário.
- Solicitações são enviadas pelo e-mail fixo da Gold à própria Gold e à cliente, sempre pendentes de confirmação e sem bloquear o horário automaticamente. Responder à cópia da Gold direciona a resposta à cliente; responder à cópia da cliente direciona à Gold.
- Servidor consulta novamente agenda, região, taxas, preços e disponibilidade antes do primeiro envio. Migração 020 mantém controle temporário de entrega e resumo sem nome/e-mail/endereço em texto aberto. Tentativas repetidas usam a mesma referência e retomam somente cópias ainda não aceitas pelo SMTP; há limites de envio e campo antispam.
- Nome, e-mail e endereço não entram no link compartilhável nem são persistidos pelo formulário no navegador. A política padrão de privacidade foi atualizada para esse fluxo.

## Sacola lateral

- Sacola abre em painel pela direita, sobre a página atual, pelo ícone do cabeçalho ou ao adicionar uma peça. Fecha pelo X, Esc, clique fora ou “Continuar escolhendo”, com foco contido no painel e rolagem de fundo bloqueada.
- Fotos, quantidades com controles +/−, remoção, limpeza e total estimado dos itens disponíveis. A seleção continua no navegador, com contador atualizado também entre abas; preços são consultados no catálogo ao abrir.
- Rodapé da sacola mantém cópia do link de seleção e abertura do Instagram para atendimento. A rota antiga `/sacola` abre o painel sobre o catálogo. No celular, a sacola usa toda a largura, com movimento reduzido respeitado.

## Categorias sem posição manual

- Removidos o campo de posição, a indicação nos resumos e as opções de ordenação por posição das categorias. O padrão passa a ser nome A–Z, mantendo busca e ordenação por nome, criação ou estado ativo.
- Migração 019 remove somente a coluna de posição das categorias, preservando nomes, identificadores, estados, datas e vínculos com produtos. As consultas da loja também usam ordem alfabética.

## Blocos e repetições na agenda

- Selecionar um dia abre blocos de 30 minutos das 07:00 às 21:00, com seleção múltipla, seleção de todos, estados de disponibilidade e atalhos para o dia anterior e seguinte. Horários antigos fora dessa grade continuam visíveis.
- Disponibilidades e bloqueios podem ser pontuais, diários, de segunda a sexta ou semanais, com data final inclusiva ou sem término. O início é a data selecionada; cada horário de uma repetição pode ser removido por inteiro, e bloqueios pontuais criam exceções às disponibilidades.
- Migração 018 acrescenta `schedule_events`, preservando as regras anteriores. Lotes são validados e salvos em uma transação autorizada, sem duplicar regras idênticas. Calendário e consulta pública aplicam os mesmos limites e bloqueios.

## Orientação do editor de conteúdo

- Campo de texto com orientação explícita para escrever em Markdown (MD), exemplos de subtítulos, listas e links nas páginas de cuidados e garantia e ajuda associada ao campo para leitores de tela.
- O corpo editável usa peso normal, sem herdar o negrito do rótulo.

## Fundo fluido na entrada do admin

- A estampa repetida foi substituída por uma composição de flores individuais da marca, com posições proporcionais, tamanhos e rotações diferentes, sem emendas entre blocos de imagem.
- O celular usa uma composição mais leve para preservar a leitura. A imagem original continua intacta e é reutilizada pelo navegador.

## Calendário de visitas no admin

- Agenda movida para cima de regiões e taxas, em calendário mensal com navegação, botão “Hoje”, escolha do mês, indicadores de horários e bloqueios e seleção por teclado.
- Painel do dia selecionado reúne horários semanais, especiais e bloqueios, com ações para adicionar e remover regras. A lista completa continua disponível em seção recolhível com busca e ordenação.
- A disponibilidade do calendário e da página pública usa a mesma regra de horários, respeitando bloqueios, datas passadas, deduplicação e o fuso de São Paulo. Os cadastros existentes são preservados.

## Ordenação nas listas do admin

- Campo “Ordenar por” em produtos, categorias, coleções, conteúdo, regiões e horários, com nome A–Z/Z–A, criação mais recente/antiga e critérios próprios de cada lista: preço, referência, status, posição, cidade, taxa ou dia e horário.
- A escolha é mantida na URL e combinada com a busca; nos produtos, a ordenação é aplicada no banco antes da paginação e preservada ao trocar de página. Nas demais listas, a ordenação mantém os campos em edição.
- Migração 017 registra a data de criação dos novos cadastros. Registros anteriores que não tinham histórico mantêm a data desconhecida e ficam por último na ordenação por criação.

## Banho e material do produto

- Cadastro com seção própria para escolher Banho em Ouro 18k, Banho em Prata 925, Banho em Ródio ou Aço Inoxidável. A opção “Não se aplica / não informado” mantém o cadastro adequado a outras linhas de produtos.
- Migração 016 adiciona a escolha ao banco sem atribuir um material aos produtos existentes. Valores permitidos são validados no servidor e no banco; o banho/material escolhido aparece na página da peça e na prévia administrativa.

## Descrição das coleções

- Coleções passam a ter nome, descrição e estado ativo, sem campo de posição. A descrição é salva no banco, exibida no resumo do registro e incluída na busca do painel.
- Migração 015 adiciona a descrição e remove a coluna de posição apenas de coleções, preservando os demais dados. Coleções são listadas por nome; categorias mantêm a ordenação por posição.

## Admin mais intuitivo

- Área de gestão com identidade própria, navegação lateral no computador e atalhos adaptados ao celular; tela de entrada renovada mantendo o acesso por código de e-mail.
- Painel com saudação, indicadores reais do catálogo, ações rápidas, últimas peças e uma lista de preparação da loja.
- Produtos com busca e filtros de publicação, categoria e disponibilidade; cadastro organizado por etapas, preços em reais e prévia das fotografias selecionadas.
- Busca instantânea de categorias, coleções, páginas e regiões, prévia de textos, taxas em reais e bloqueio de dia inteiro sem digitação de códigos.
- Formulários com indicação de alterações não salvas, feedback de salvamento e limpeza dos novos cadastros após sucesso. As operações e os valores continuam validados no servidor.

## Admin com código por e-mail

- Acesso sem senha do site, por código de seis dígitos enviado exclusivamente para `goldsummerstore@gmail.com`, com validade de dez minutos, uso único e vínculo ao navegador que fez a solicitação.
- Limites de envio e tentativas persistidos no banco, transporte SMTP, migração 014 e criação da primeira conta somente após confirmação do código. Sessões e operações privadas continuam autorizadas no servidor.
- `admin:email` configura a senha de app do Gmail com entrada oculta no terminal; envio real depende dessa configuração. `admin:recover` encerra sessões e invalida códigos pendentes.

## Texto dos cuidados sem negritos

- Migração 013 remove os negritos do corpo da página “Cuidados com as peças”, preservando o texto, os subtítulos, as listas e o link para o Instagram.

## Menu superior responsivo

- Menu de três tracinhos exibido apenas no layout móvel, até 1040 px, quando as opções do menu horizontal ficam ocultas. No desktop, o cabeçalho mostra somente o menu horizontal.

## Cuidados com as peças

- Migração 012 torna visível a página “Cuidados com as peças” com o texto enviado pela proprietária, organizado em introdução, listas de cuidados com semijoias e peças folheadas, óculos de sol e relógios, contato pelo Instagram e a assinatura da Gold.
- Subtítulos e negritos destacam os cuidados, incluindo a retirada das semijoias antes de dormir e a ausência de resistência à água dos relógios. O conteúdo continua editável no painel.

## Página de garantia

- Títulos e links da garantia simplificados para “Garantia”, incluindo a página, a Home, os produtos e o campo do painel.
- Migração 011 substitui o rascunho pelo texto enviado pela proprietária e torna a página visível, com subtítulos, listas, negritos e links para Instagram e a base legal no Planalto. O conteúdo continua editável no painel.

## Taxas por bairro em São Francisco do Sul

- Miranda, Gamboa e Ervino: R$ 15,00; Praias e Iperoba: R$ 10,00; Paulas e Rocio Grande: R$ 5,00.
- Demais bairros já listados (Acaraí, Água Branca, Centro, Reta e Rocio Pequeno) gratuitos; outras localidades de São Francisco do Sul sob consulta pelo Instagram.
- Migração 010 atualiza os valores compartilhados pelas páginas de entregas e Gold em sua casa, preservando a taxa de Barra do Sul.

## Condições de envio

- Página de entregas informa que o frete por Correios ou transportadora é calculado por pedido, conforme a localidade e o peso da caixa.
- Envios pelos Correios exclusivos para semijoias, sem produtos Natura e Avon.

## Entregas e taxas

- Quatro links no rodapé para retirada na Gold, entregas em São Francisco do Sul, entregas em Barra do Sul e envios por transportadora/correios, cada um abrindo a seção correspondente em `/entregas`.
- Página com retirada gratuita e taxas locais por bairro, usando as mesmas regiões e valores da Gold em sua casa conforme confirmação da proprietária. Frete e prazo de envios consultados pelo Instagram.

## Nome do Instagram no rodapé

- Link do Instagram na área “Siga a Gold” exibe “Instagram” no lugar do nome de usuário.

## Contato no rodapé

- Área “Entre em contato” com um único link “Contato e atendimento” para `/contato`, substituindo o endereço de e-mail e o link “Contato por e-mail”.

## Redes profissionais da fundadora

- Card rosa “Conecte-se comigo” abaixo da foto na página “A fundadora”, com uma breve mensagem e links do LinkedIn e GitHub da Maria em formato de botão, no computador e no celular, com abertura em nova aba.

## Texto da fundadora

- Parágrafo sobre a formação no Instituto Federal Catarinense substituído pelo texto enviado pela proprietária, com a remoção do trecho sobre a chegada do instituto à cidade.

## Cor do cabeçalho e do card do catálogo

- Fundo do cabeçalho e do card de catálogo vazio ou sem resultados atualizado para `#f7a8b8`.

## Contato por e-mail

- Página de contato com seção dedicada ao e-mail da Gold e botão “Enviar e-mail”, que abre o aplicativo de e-mail da pessoa.
- Acesso direto pelo rodapé e cartões adaptados ao computador e ao celular, mantendo o atendimento comercial pelo Instagram.

## Novo rodapé institucional

- Layout em cinco colunas inspirado na referência: logo, contato e Instagram, pagamento e entrega, institucional e segurança; divisórias e faixa inferior de direitos autorais.
- Mantidas as cores escolhidas para a Gold, a assinatura em branco e rosa claro e a tipografia do site.
- Formas de pagamento confirmadas pela proprietária: Pix, crédito Mastercard/Elo/Visa, débito e dinheiro.
- Entrega com retirada, atendimento em São Francisco do Sul e Barra do Sul com ou sem taxa conforme a localidade, e envio por transportadora e Correios.
- Colunas adaptadas para tablet e celular, preservando os links das páginas e o contato comercial pelo Instagram.
- TikTok oficial `@goldsummerstore` incluído na área “Siga a Gold”, com ícone e link ao lado do Instagram.

## A fundadora

- Página atualizada com a foto fornecida pela proprietária e o texto de apresentação da Maria, com abertura em negrito e assinatura em duas linhas.
- Foto ao lado do texto no computador e acima dele no celular, preservando a proporção da imagem original.
- Texto e foto armazenados no banco e editáveis pelo painel; original em `Imagens/fundadora.png` preservado.

## História da Gold

- Página “História da Gold” atualizada com o texto aprovado pela proprietária, em oito parágrafos e com a frase final em destaque.
- Migração 007 publica o conteúdo na página institucional; o texto continua editável no painel administrativo.

## Banco local persistente e exportação

- MySQL exclusivo da Gold em Docker Compose, na porta local 3308, com dados em volume persistente e credenciais fora do código.
- Comando `db:local` prepara o banco e aplica migrações; `db:up` e `db:stop` controlam o serviço preservando os dados.
- `db:backup` exporta o banco e as imagens em SQL compactado para a futura migração à hospedagem.
- Painel administrativo conectado ao banco; criação da conta exige senha e confirmação do autenticador no terminal da proprietária.

## Busca pela lupa do cabeçalho

- Janela de pesquisa no computador e no celular, com sugestões ao digitar para produtos, tipos de peça e catálogos.
- Produtos publicados com foto, preço atual, referência e disponibilidade; acesso ao produto ou aos resultados completos no catálogo.
- Categorias e seções reconhecem acentos, singular e plural. A busca por um tipo também encontra os produtos cadastrados nessa categoria.
- Sem resultados ou em caso de falha na consulta, a navegação por categorias e catálogos permanece disponível.
- Requisições antigas são canceladas; a janela fecha por Esc, botão ou clique fora e devolve o foco à lupa.

## Links do rodapé

- Link “Catálogo” removido da seção “A Gold”.

## Quadro de mensagens do catálogo

- Fundo das mensagens de catálogo vazio ou sem resultados atualizado para `#faa7b8`.

## Menu superior

- Fundo do cabeçalho em `#faa7b8` e letras em `#6b0a27`, na landing e nas páginas internas.

## Cores vivas nas páginas internas

- Botões, títulos e textos em `#6b0a27`, com texto branco nos botões; painéis em `#ffa5c5`, acompanhando as cores escolhidas para os menus.
- Bordas e detalhes em rosa mais vivo, substituindo os tons acinzentados de malva. Estampa floral mantida bem discreta e landing preservada.

## Cor do rodapé

- Fundo do menu inferior atualizado para `#6b0a27`, mantendo textos brancos e a logo em branco e rosa claro.

## Estampa floral nas páginas internas

- Estampa oficial de flores da Gold aplicada ao fundo das páginas internas com opacidade de 3,5%, adaptada ao computador e ao celular.
- Landing page, menus e rodapé conservam seus fundos; a estampa fica atrás do conteúdo e não interfere nos cliques.

## Cores dos menus definidas pela proprietária

- Menu inferior com fundo `#820d2f` e menu superior com fundo `#ffa5c5`.
- Texto do menu superior em rosa escuro para manter o contraste sobre o fundo escolhido.

## Rosa claro no menu superior

- Cabeçalho em rosa claro mais vivo e luminoso, com menos cinza, na landing e nas páginas internas.

## Rodapé em rosa profundo

- Fundo em rosa mais escuro e intenso, com textos e links brancos.
- Assinatura da Gold em branco e rosa claro, com filtro de cor que preserva os contornos e detalhes originais; arquivo da marca preservado.
- Foco de teclado em rosa claro para manter a navegação visível sobre o fundo escuro.

## Rosa queimado e malva

- Páginas internas com botões em rosa queimado, detalhes em malva e fundos neutros suaves.
- Rodapé em rosa envelhecido, mais escuro e menos saturado, com texto escuro para preservar o contraste.
- Cores oficiais da marca e paleta sazonal da landing preservadas.

## Tipografia do site

- Estilo da referência aplicado em todo o site: Lora em itálico, peso 500, nos títulos; Lora regular nos textos, menus, botões e formulários.
- Títulos da landing, páginas internas, produtos, filtros, serviços e rodapé compartilham o mesmo estilo, com tamanhos adaptados a cada contexto.
- Texto dos filtros reduzido para 14 px, com rótulos e campos em Lora regular, sem negrito.

## Categorias na landing page

- Removidos os links avulsos “Colares”, “Correntes” e “Outros” abaixo das categorias ilustradas. As opções continuam disponíveis no filtro do catálogo.

## Rosa da Gold

- Rodapé em rosa claro da marca, com texto escuro e assinatura oficial sem alteração de brilho.
- Páginas internas usam rosa nos botões, filtros, cabeçalho e detalhes, com fundos suaves.
- A paleta sazonal da landing page permanece independente das páginas internas.

## Natura & Avon

- Marcas reunidas em uma única opção no menu e página de catálogo, com filtro para escolher Natura ou Avon.
- Links antigos das duas marcas continuam abrindo a página conjunta.

## Marca no cabeçalho

- Link “Home” adicionado antes das categorias nos menus do computador e do celular.
- Menu superior usa apenas a flor oficial da marca, com tamanho adaptado ao computador e ao celular. A assinatura completa permanece no rodapé.

## Filtros responsivos do catálogo

- Filtros em barra lateral à esquerda no computador e botão com ícone que abre um modal em telas de até 800 px.
- Modal com fechamento pelo botão, tecla Esc ou fundo, contenção do foco e bloqueio da rolagem da página. O atalho de busca do cabeçalho também abre os filtros no celular.
- Campos, parâmetros de busca e limpeza por linha do catálogo preservados.
- Opção “Semijoias” removida do filtro de categoria; a linha continua disponível na navegação.
- Campo “Disponibilidade” removido dos filtros no computador e no celular.
- Largura do painel de filtros no computador ampliada de 280 px para 340 px.
- Contêiner do catálogo ampliado para até 1680 px, oferecendo mais espaço para os resultados no computador.
- Categoria “Correntes” incluída na linha Semijoias e no catálogo geral. “Pulseiras” permanece disponível, sem duplicação; a migração 006 garante o cadastro das duas categorias no banco.

## Atualização editorial

- Nova página inicial com abertura fotográfica, oito categorias ilustradas e os editoriais Borboleta e Búzios.
- Cabeçalho com busca, atalhos de seleção e menu ilustrado. Rodapé e páginas internas em creme, vinho e dourado.
- A migração 004 adiciona as novas categorias e registra os editoriais no Gold Admin. O catálogo conserva seus produtos e as categorias existentes.

## Versão inicial

- Vitrine editorial com arte oficial, catálogo, detalhes, favoritos, sacola e links de solicitação.
- Atendimento domiciliar com regiões e taxas iniciais, regras recorrentes, exceções e bloqueios.
- Gold Admin com edição de catálogo, mídia, instituições e agenda, prévia de rascunhos e indicadores.
- Migrações MySQL, login com segundo fator, recuperação e testes.
