USE happystore;

ALTER TABLE users
  MODIFY COLUMN password_hash VARCHAR(255) DEFAULT NULL,
  ADD COLUMN google_subject VARCHAR(255) DEFAULT NULL,
  ADD UNIQUE KEY uq_users_google_subject (google_subject);

ALTER TABLE orders
  ADD COLUMN idempotency_key CHAR(36) DEFAULT NULL,
  ADD UNIQUE KEY uq_orders_user_idempotency (user_id, idempotency_key);

CREATE TABLE order_email_deliveries (
  order_id    INT PRIMARY KEY,
  status      ENUM('sending','sent','failed') NOT NULL,
  error_code  VARCHAR(100) DEFAULT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_order_email_deliveries_order
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);
