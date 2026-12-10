UPDATE regions SET min_fee=1500, max_fee=1500
WHERE city='São Francisco do Sul' AND neighborhood IN ('Miranda','Gamboa','Ervino');

UPDATE regions SET min_fee=1000, max_fee=1000
WHERE city='São Francisco do Sul' AND neighborhood IN ('Praias','Iperoba');

UPDATE regions SET min_fee=500, max_fee=500
WHERE city='São Francisco do Sul' AND neighborhood IN ('Paulas','Rocio Grande');

UPDATE regions SET min_fee=0, max_fee=0
WHERE city='São Francisco do Sul' AND neighborhood IN ('Acaraí','Água Branca','Centro','Reta','Rocio Pequeno');
