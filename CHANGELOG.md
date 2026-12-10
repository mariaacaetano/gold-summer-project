# Histórico

## Banco local persistente e exportação

- MySQL exclusivo da Gold em Docker Compose, na porta local 3308, com dados em volume persistente e credenciais fora do código.
- Comando `db:local` prepara o banco e aplica migrações; `db:up` e `db:stop` controlam o serviço preservando os dados.
- `db:backup` exporta o banco e as imagens em SQL compactado para a futura migração à hospedagem.
- Painel administrativo conectado ao banco; criação da conta exige senha e confirmação do autenticador no terminal da proprietária.

## Tipografia do site

- Estilo da referência aplicado em todo o site: Lora em itálico, peso 500, nos títulos; Lora regular nos textos, menus, botões e formulários.
- Títulos da landing, páginas internas, produtos, filtros, serviços e rodapé compartilham o mesmo estilo, com tamanhos adaptados a cada contexto.
- Texto dos filtros reduzido para 14 px, com rótulos e campos em Lora regular, sem negrito.

## Atualização editorial

- Nova página inicial com abertura fotográfica, oito categorias ilustradas e os editoriais Borboleta e Búzios.
- Cabeçalho com busca, atalhos de seleção e menu ilustrado. Rodapé e páginas internas em creme, vinho e dourado.
- A migração 004 adiciona as novas categorias e registra os editoriais no Gold Admin. O catálogo conserva seus produtos e as categorias existentes.

## Versão inicial

- Vitrine editorial com arte oficial, catálogo, detalhes, favoritos, sacola e links de solicitação.
- Atendimento domiciliar com regiões e taxas iniciais, regras recorrentes, exceções e bloqueios.
- Gold Admin com edição de catálogo, mídia, instituições e agenda, prévia de rascunhos e indicadores.
- Migrações MySQL, login com segundo fator, recuperação e testes.
