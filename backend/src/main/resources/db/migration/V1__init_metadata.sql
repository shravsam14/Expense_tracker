CREATE TABLE IF NOT EXISTS app_metadata (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    meta_key VARCHAR(100) NOT NULL UNIQUE,
    meta_value VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO app_metadata (meta_key, meta_value)
VALUES ('schema_initialized', 'true')
ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value);
