CREATE TABLE visit_requests (
 id CHAR(36) PRIMARY KEY,
 payload_hash CHAR(64) NOT NULL,
 summary JSON NOT NULL,
 gold_sent BOOLEAN NOT NULL DEFAULT FALSE,
 customer_sent BOOLEAN NOT NULL DEFAULT FALSE,
 lease_token CHAR(36) NULL,
 processing_until DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX visit_requests_expiry (created_at)
);
