# Arquitetura

Next.js App Router, React e TypeScript servem a vitrine e o painel no mesmo aplicativo Node.js. O CSS editorial utiliza a fonte serifada Lora, hospedada localmente. As animações são CSS e respeitam movimento reduzido. CSS nativo mantém o sistema visual pequeno. O cliente MySQL2 e migrações SQL evitam uma etapa de geração de ORM e permitem revisar as consultas e restrições diretamente.

`app` contém as rotas. `components` mantém formulários e interações. `lib` reúne domínio, consultas, segurança e validação. `db` contém migrações aplicadas sob bloqueio do banco. Os processos usam pool pequeno, com consultas parametrizadas e mudanças administrativas transacionais.

As imagens enviadas ficam em uma tabela de mídia após recodificação WebP. Assim sobrevivem à substituição do diretório da aplicação e acompanham o backup do banco. A rota de mídia verifica a visibilidade atual ou uma sessão administrativa. Compare o crescimento do banco e o tamanho dos dumps com os limites do plano.

Dados de clientes e pedidos são dispensáveis. O navegador guarda apenas identificadores e quantidades nas seleções. O link recebe um formato versionado validado no servidor. Usar o site sem banco é possível para prévia da identidade e do catálogo vazio. A operação administrativa, o catálogo cadastrado e a agenda requerem conexão real.

A marca em `public/marca` deriva dos originais em `Imagens/midia kit`. A fotografia de abertura e as duas cenas de campanha em `public/editorial` são recortes de `Imagens/landing`. Os títulos e links das cenas são renderizados em HTML. As fotos de categoria vêm de `Imagens/menu`. Os originais permanecem nessas pastas.
