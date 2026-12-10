# Segurança e privacidade

O painel usa um código de seis dígitos enviado somente para `goldsummerstore@gmail.com`, conforme escolha da proprietária, sem senha do site nem TOTP. O destinatário é fixo no servidor e não vem de parâmetros do navegador nem do conteúdo editável da loja. SMTP exige TLS fora de loopback. A senha de app é configurada no terminal privado, fica fora do Git e nunca é devolvida ao navegador.

O código expira em dez minutos e é vinculado a um segredo aleatório de 256 bits em cookie HttpOnly, SameSite Strict e Secure em HTTPS. O banco guarda apenas hashes do segredo e do par segredo/código. Existem cinco tentativas por código, um intervalo mínimo de um minuto entre envios e até cinco envios em quinze minutos, com limites compartilhados entre processos no banco. A verificação usa uma transação com bloqueio de linha e consome o código antes de criar a sessão; reenvio confirmado invalida o código anterior daquele navegador. Falhas de SMTP não deixam um código utilizável. A primeira conta só é criada depois da confirmação do código.

Sessões persistidas por hash expiram em oito horas, usam cookies HttpOnly e SameSite Strict e recebem Secure em HTTPS. O servidor só reconhece sessões vinculadas ao e-mail autorizado da Gold. O painel permite encerrar todas as sessões; `admin:recover` também revoga códigos pendentes pelo terminal. As colunas e utilitários de credenciais antigos permanecem para compatibilidade com backups, mas os fluxos públicos não aceitam senha, TOTP ou códigos de recuperação antigos.

O servidor autoriza ações administrativas e prévias. As Server Actions comparam a origem com o host e os cookies administrativos são restritos. A CSP usa nonce nos scripts. Estilos inline cobrem as posições de imagens e a renderização do framework. Consultas usam parâmetros e os valores que selecionam tabelas passam por enumeração. O upload valida o formato decodificado e as dimensões, remove metadados na recodificação e só serve WebP. Imagens verificam a visibilidade atual e usam `no-store`.

Cookies administrativos servem à sessão. A hospedagem pode registrar IP, URL, horários e erros técnicos. Links compartilhados podem aparecer em logs técnicos. O Instagram tem suas próprias práticas. Valide a política final, a retenção real de logs e o tratamento operacional de dados conforme a LGPD antes da publicação.

## Riscos operacionais

O limite de envios pode pausar a solicitação de novos códigos durante tráfego malicioso; códigos já enviados continuam válidos até o vencimento ou consumo. Valide limites de requisição da hospedagem e investigue sem registrar códigos ou credenciais SMTP. Proteja a conta Gmail com verificação em duas etapas: quem controla a caixa de entrada pode acessar o admin. Proteja os dumps e as configurações SMTP separadamente. Após vazamento da senha de app, revogue-a no Google, configure uma nova e encerre as sessões com `admin:recover`. Acompanhe atualizações do lockfile com auditoria de dependências.
