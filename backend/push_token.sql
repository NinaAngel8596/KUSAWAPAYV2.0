-- Tabla para los push tokens de KusawaPay (notificaciones remotas).
-- Un contrato (sales.id) puede tener varios dispositivos; un token es único.
-- REQUISITO ANTES DE SUBIR backend/push_token.php.

CREATE TABLE IF NOT EXISTS app_push_tokens (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sale_id       BIGINT UNSIGNED NOT NULL,
  push_token    VARCHAR(255)    NOT NULL,
  plataforma    VARCHAR(16)     NOT NULL DEFAULT 'android',
  created_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_push_token (push_token),
  KEY idx_sale (sale_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
