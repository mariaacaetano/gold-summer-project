# Segurança e privacidade

O painel exige senha com scrypt e TOTP ou código de recuperação de uso único. O segredo TOTP é protegido com AES-256-GCM. Sessões persistidas por hash expiram em oito horas, usam cookies HttpOnly e SameSite Strict e recebem Secure em HTTPS. O painel permite encerrar todas as sessões. O último contador TOTP usado impede repetição no mesmo intervalo. O limite de tentativas persiste no banco por conta e globalmente.

O servidor autoriza ações administrativas e prévias. As Server Actions comparam a origem com o host e os cookies administrativos são restritos. A CSP usa nonce nos scripts. Estilos inline cobrem as posições de imagens e a renderização do framework. Consultas usam parâmetros e os valores que selecionam tabelas passam por enumeração. O upload valida o formato decodificado e as dimensões, remove metadados na recodificação e só serve WebP. Imagens verificam a visibilidade atual e usam `no-store`.

O site não pede endereço ou cadastro às clientes. Favoritos e sacola usam armazenamento local. Cookies administrativos servem à sessão. A hospedagem pode registrar IP, URL, horários e erros técnicos. Links compartilhados podem aparecer em logs técnicos. O Instagram tem suas próprias práticas. Valide a política final, a retenção real de logs e o tratamento operacional de dados conforme a LGPD antes da publicação.

## Riscos operacionais

O limite global pode pausar o login administrativo durante tráfego malicioso. Valide limites de requisição do hPanel e investigue sem registrar credenciais. Proteja os dumps, as chaves e os códigos de recuperação com acessos distintos. Após vazamento da chave, rotacione-a e reprovisione o TOTP das contas autorizadas pelo procedimento de recuperação. Acompanhe atualizações do lockfile com auditoria de dependências.
