INSERT IGNORE INTO categories (id,name,position) VALUES ('gargantilhas','Gargantilhas',7),('relogios','Relógios',8),('oculos','Óculos',9),('tornozeleiras','Tornozeleiras',10);
UPDATE content SET title='Gold Summer Store',body='Mais do que acessórios, um estilo de vida.' WHERE id='inicio' AND title='A beleza floresce no verão.' AND body='Acessórios femininos para iluminar seus dias.';
INSERT IGNORE INTO content (id,title,body,position,on_home,visible) VALUES
 ('borboleta','Conjunto Borboleta','Delicadeza e brilho em cada detalhe.',3,1,1),
 ('buzios','Conjunto Búzios','O charme do mar em uma composição atemporal.',8,1,1);
