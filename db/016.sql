ALTER TABLE products ADD COLUMN finish VARCHAR(24) NULL,
ADD CONSTRAINT ck_product_finish CHECK (finish IS NULL OR finish IN ('ouro-18k','prata-925','rodio','aco-inoxidavel'));
