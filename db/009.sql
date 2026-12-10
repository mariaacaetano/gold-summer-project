UPDATE content SET body=REPLACE(
  body,
  'Estudei no Instituto Federal Catarinense, que na época tinha acabado de chegar à cidade, e comecei a trabalhar assim que terminei o ensino médio. Desde então, uma coisa esteve presente em todos os meus trabalhos: o contato com pessoas. Sempre gostei de entender o que alguém precisa e pensar em como posso ajudar. Às vezes, é encontrando o produto que a pessoa procurava. Outras vezes, é só ouvindo com atenção e dando espaço pra ela falar.',
  'Estudei no Instituto Federal Catarinense, e comecei a trabalhar assim que terminei o ensino médio. Desde então, uma coisa esteve presente em todos os meus trabalhos: o contato com pessoas. Sempre gostei de entender o que alguém precisa e pensar em como posso ajudar. Às vezes, é encontrando o produto que a pessoa procurava. Outras vezes, é só ouvindo com atenção e dando espaço pra ela falar.'
) WHERE id='fundadora';
