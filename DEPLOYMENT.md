# Implantação na Hostinger

Node.js 22, Next.js full-stack e banco MySQL estão documentados para Business/Unlimited. Confirme a configuração da conta no hPanel antes da primeira publicação. [Aplicações Node.js](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) · [MySQL e Node.js](https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/) · [Limites](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/)

1. Após autorização, prepare um repositório privado ou um ZIP do código com o lockfile. Exclua `.env.local`, artefatos de compilação, dependências e credenciais. Instale com `npm ci`, compile com `npm run build` e use `npm start` para iniciar.

   No painel da Hostinger, mantenha o comando de compilação `npm run build` e a saída `.next`. O script do projeto já seleciona Webpack e o carregamento nativo de `next.config.ts`, evitando a incompatibilidade do Turbopack com a glibc do ambiente de compilação. A Hostinger documenta o uso de Webpack para Next.js 16.3.3 ou superior: [compatibilidade de compilação](https://www.hostinger.com/support/how-to-fix-next-js-16-turbopack-build-errors-on-hostinger/).

2. Crie uma base MySQL exclusiva com `utf8mb4`. Use o host informado pelo painel, normalmente `127.0.0.1`. Codifique usuário e senha para uso em URL. Configure `DATABASE_URL`, `APP_URL` com a origem HTTPS canônica e as variáveis SMTP por um canal privado. Preserve a `TOTP_KEY` de instalações antigas, se existir, fora do backup do banco.
3. Em terminal administrativo autorizado, aplique `npm run db:migrate` e configure o envio Gmail com `npm run admin:email`. Se o plano não permitir executar o CLI no servidor, valide com a Hostinger um acesso temporário MySQL restrito ao IP de administração para executar os comandos. Remova o acesso temporário ao terminar.
4. Valide a origem pública, certificado e encaminhamento do proxy, cookies Secure, acesso pelo código recebido no e-mail da Gold, imagens, envio de formulários e limites de pacote do MySQL. A aplicação guarda os uploads no próprio banco. Confirme a leitura após reiniciar e reimplantar.
5. Antes de alterar o domínio, atualize `APP_URL`, configure DNS e TLS, redirecione aliases para o canônico e recompile. Atualize e revalide o sitemap.

## Backup, atualizações e restauração

No ambiente local com Docker, execute `npm run db:backup`. O arquivo `backups/gold-summer-*.sql.gz` contém as tabelas e os uploads do banco, incluindo os registros das migrações. As imagens binárias são exportadas em hexadecimal. O dump usa uma transação consistente e omite comandos globais de GTID e criação de tablespaces; evite executar migrações enquanto a exportação estiver em andamento.

Para migrar, importe o SQL em uma base nova e vazia no destino. Se necessário, descompacte o `.sql.gz` antes da importação. Configure `DATABASE_URL`, `APP_URL` e as variáveis SMTP no servidor, depois aplique apenas as migrações pendentes. As contas administrativas e os dados cadastrados acompanham o banco; preserve separadamente a `TOTP_KEY` de instalações antigas, se existir. Valide o recebimento real do código e o login, catálogo e mídia no novo ambiente antes de alterar o domínio.

Exportar banco e mídia juntos em arquivo protegido. Verificar a inclusão de todos os objetos e preservar uma cópia segura de `TOTP_KEY` separadamente. Confirmar retenção no hPanel. Antes de migrar, restaurar uma cópia em banco de homologação e testar catálogo, agenda e login. Aplicar as migrações pendentes depois do backup, instalar a versão e conferir os fluxos essenciais. Para recuperar, restaurar um dump em banco separado, configurar a mesma chave, validar e apontar o aplicativo para a base recuperada. Sessões restauradas podem ser revogadas removendo-as da base por procedimento administrativo autorizado.

Limites e política de backup da conta, disponibilidade de terminal, capacidade do banco, conexão e restauração no ambiente real ainda dependem de validação no hPanel.
