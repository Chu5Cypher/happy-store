USE happystore;

CREATE TABLE support_messages (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  sender_role ENUM('customer', 'admin') NOT NULL,
  topic       VARCHAR(100) DEFAULT NULL,
  body        TEXT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_support_messages_user_id_id (user_id, id),
  CONSTRAINT fk_support_messages_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
