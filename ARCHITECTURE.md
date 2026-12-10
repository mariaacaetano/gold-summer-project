# Arquitetura

Next.js App Router, React e TypeScript servem a vitrine e o painel no mesmo aplicativo Node.js. O CSS editorial utiliza a fonte serifada Lora, hospedada localmente. As animações são CSS e respeitam movimento reduzido. CSS nativo mantém o sistema visual pequeno. O cliente MySQL2 e migrações SQL evitam uma etapa de geração de ORM e permitem revisar as consultas e restrições diretamente.

`app` contém as rotas. `components` mantém formulários e interações. `lib` reúne domínio, consultas, segurança e validação. `db` contém migrações aplicadas sob bloqueio do banco. Os processos usam pool pequeno, com consultas parametrizadas e mudanças administrativas transacionais.

O layout administrativo delimita `.admin-app` e carrega `app/admin/admin.css`; o cabeçalho e o rodapé públicos ficam ocultos nesse contexto. `components/admin-shell.tsx` organiza a navegação e os atalhos. Consultas e formulários continuam no servidor, enquanto `admin-inputs.tsx` implementa buscas locais, campos monetários, prévias de fotos e texto. Os preços visíveis em reais são enviados como centavos inteiros e passam pelas validações existentes. O filtro de publicação só é aplicado às consultas administrativas com `all: true`.

O login usa `lib/email-login.ts` e `lib/admin-mail.ts`: Nodemailer envia códigos temporários por SMTP exclusivamente para o e-mail fixo da Gold. A migração 014 adiciona desafios com hashes, expiração e tentativas e permite contas sem senha/TOTP. A verificação transacional cria a conta após prova de acesso ao e-mail e mantém a autorização de cada operação no servidor. `scripts/email-admin.ts` configura o envio Gmail em arquivo privado ou revoga sessões e códigos pelo terminal.

As imagens enviadas ficam em uma tabela de mídia após recodificação WebP. Assim sobrevivem à substituição do diretório da aplicação e acompanham o backup do banco. A rota de mídia verifica a visibilidade atual ou uma sessão administrativa. Compare o crescimento do banco e o tamanho dos dumps com os limites do plano.

O ambiente local dispõe de um MySQL exclusivo em Docker Compose, exposto apenas em `127.0.0.1:3308`. O volume nomeado guarda os dados; segredos por arquivo mantêm as senhas fora do Compose e do código. `scripts/local-db.ts` prepara a configuração, preserva a chave TOTP existente, aplica migrações e exporta backups SQL compactados. O formato de exportação permite mover os dados para uma base MySQL da hospedagem sem depender do volume Docker local.

A marca em `public/marca` deriva dos originais em `Imagens/midia kit`. A fotografia de abertura e as duas cenas de campanha em `public/editorial` são recortes de `Imagens/landing`. Os títulos e links das cenas são renderizados em HTML. As fotos de categoria vêm de `Imagens/menu`. Os originais permanecem nessas pastas.
