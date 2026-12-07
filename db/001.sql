CREATE TABLE IF NOT EXISTS categories (
 id VARCHAR(64) PRIMARY KEY, name VARCHAR(100) NOT NULL, position INT NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS collections (
 id VARCHAR(64) PRIMARY KEY, name VARCHAR(100) NOT NULL, position INT NOT NULL DEFAULT 0, active BOOLEAN NOT NULL DEFAULT TRUE
);
CREATE TABLE IF NOT EXISTS products (
 id VARCHAR(64) PRIMARY KEY, sku VARCHAR(60) NOT NULL UNIQUE, name VARCHAR(160) NOT NULL,
 description TEXT NOT NULL, category_id VARCHAR(64) NOT NULL, collection_id VARCHAR(64),
 cents INT UNSIGNED NOT NULL, promo INT UNSIGNED, available BOOLEAN NOT NULL, launch BOOLEAN NOT NULL,
 featured BOOLEAN NOT NULL, published BOOLEAN NOT NULL, material VARCHAR(250) NOT NULL,
 dimensions VARCHAR(250) NOT NULL, care TEXT NOT NULL, warranty TEXT NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 CONSTRAINT fk_category FOREIGN KEY (category_id) REFERENCES categories(id),
 CONSTRAINT fk_collection FOREIGN KEY (collection_id) REFERENCES collections(id),
 CONSTRAINT ck_price CHECK (promo IS NULL OR promo < cents),
 INDEX idx_catalog (published,category_id,available), INDEX idx_collection (published,collection_id)
);
CREATE TABLE IF NOT EXISTS media (
 id VARCHAR(64) PRIMARY KEY, data MEDIUMBLOB NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS photos (
 product_id VARCHAR(64) NOT NULL, media_id VARCHAR(64) NOT NULL, position INT NOT NULL, alt VARCHAR(180) NOT NULL,
 PRIMARY KEY(product_id,position), UNIQUE(product_id,media_id),
 FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE, FOREIGN KEY(media_id) REFERENCES media(id)
);
CREATE TABLE IF NOT EXISTS content (
 id VARCHAR(64) PRIMARY KEY, title VARCHAR(180) NOT NULL, body TEXT NOT NULL, image_id VARCHAR(64),
 visible BOOLEAN NOT NULL DEFAULT FALSE, position INT NOT NULL DEFAULT 0, on_home BOOLEAN NOT NULL DEFAULT FALSE,
 FOREIGN KEY(image_id) REFERENCES media(id)
);
CREATE TABLE IF NOT EXISTS regions (
 id VARCHAR(64) PRIMARY KEY, city VARCHAR(120) NOT NULL, neighborhood VARCHAR(120) NOT NULL,
 min_fee INT UNSIGNED NOT NULL, max_fee INT UNSIGNED NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
 CHECK (max_fee>=min_fee)
);
CREATE TABLE IF NOT EXISTS schedule (
 kind ENUM('recurring','extra','blocked') NOT NULL, day VARCHAR(10) NOT NULL, time VARCHAR(5) NOT NULL,
 PRIMARY KEY(kind,day,time)
);
CREATE TABLE IF NOT EXISTS admins (
 id INT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(254) NOT NULL UNIQUE, password_hash VARCHAR(200) NOT NULL,
 totp_encrypted VARCHAR(250) NOT NULL, last_totp BIGINT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
 token CHAR(64) PRIMARY KEY, admin_id INT NOT NULL, expires_at DATETIME NOT NULL,
 FOREIGN KEY(admin_id) REFERENCES admins(id) ON DELETE CASCADE, INDEX (expires_at)
);
CREATE TABLE IF NOT EXISTS recovery_codes (
 hash CHAR(64) PRIMARY KEY, admin_id INT NOT NULL, FOREIGN KEY(admin_id) REFERENCES admins(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS attempts (bucket CHAR(64) PRIMARY KEY, attempts INT NOT NULL, expires_at DATETIME NOT NULL, INDEX(expires_at));
CREATE TABLE IF NOT EXISTS audit (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, admin_id INT, action VARCHAR(120) NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(admin_id) REFERENCES admins(id) ON DELETE SET NULL
);
INSERT IGNORE INTO categories (id,name,position) VALUES ('brincos','Brincos',1),('colares','Colares',2),('aneis','Anéis',3),('pulseiras','Pulseiras',4),('conjuntos','Conjuntos',5),('outros','Outros',6);
INSERT IGNORE INTO regions (id,city,neighborhood,min_fee,max_fee) VALUES
 ('centro','São Francisco do Sul','Centro',0,0), ('rocio-pequeno','São Francisco do Sul','Rocio Pequeno',0,0),
 ('rocio-grande','São Francisco do Sul','Rocio Grande',0,0), ('acarai','São Francisco do Sul','Acaraí',0,0),
 ('paulas','São Francisco do Sul','Paulas',0,0), ('agua-branca','São Francisco do Sul','Água Branca',0,0),
 ('reta','São Francisco do Sul','Reta',1000,1500), ('iperoba','São Francisco do Sul','Iperoba',1000,1500),
 ('praias','São Francisco do Sul','Praias',1000,1500), ('miranda','São Francisco do Sul','Miranda',1000,1500),
 ('gamboa','São Francisco do Sul','Gamboa',1000,1500), ('ervino','São Francisco do Sul','Ervino',1000,1500),
 ('barra-do-sul','Balneário Barra do Sul','',1500,1500);
INSERT IGNORE INTO content (id,title,body,position,on_home,visible) VALUES
 ('inicio','A beleza floresce no verão.','Acessórios femininos para iluminar seus dias.',0,0,1),
 ('historia','História da Gold','',10,1,0),('fundadora','A fundadora','',11,1,0),
 ('garantia','Garantia e direitos do consumidor','',12,0,0),('cuidados','Cuidados e conservação','',13,0,0),
 ('privacidade','Política de privacidade','',14,0,0),('contato','Contato e atendimento','',15,0,0);
