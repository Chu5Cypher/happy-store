-- HappyStore – CSDL cửa hàng đồ chơi (MySQL 8 / MariaDB XAMPP)
-- Chạy bằng MySQL Workbench hoặc phpMyAdmin (XAMPP)

DROP DATABASE IF EXISTS happystore;
CREATE DATABASE happystore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE happystore;

-- ========== DANH MỤC ==========
CREATE TABLE categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  code        VARCHAR(20)  NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ========== THƯƠNG HIỆU ==========
CREATE TABLE brands (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL UNIQUE,
  logo_url   VARCHAR(500) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ========== SẢN PHẨM ==========
CREATE TABLE products (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  code             VARCHAR(30)  NOT NULL UNIQUE,
  name             VARCHAR(200) NOT NULL,
  brand_id         INT DEFAULT NULL,
  category_id      INT NOT NULL,
  price            INT UNSIGNED NOT NULL,
  original_price   INT UNSIGNED DEFAULT NULL,
  discount_percent TINYINT UNSIGNED DEFAULT NULL,
  promo_tag        VARCHAR(150) DEFAULT NULL,
  description      TEXT,
  stock            INT UNSIGNED NOT NULL DEFAULT 0,
  is_new           BOOLEAN NOT NULL DEFAULT FALSE,
  is_hot           BOOLEAN NOT NULL DEFAULT FALSE,
  age_group        ENUM('1-3','3-6','6-12','12+') DEFAULT NULL,
  min_age          TINYINT UNSIGNED DEFAULT NULL,
  max_age          TINYINT UNSIGNED DEFAULT NULL,
  image_url        VARCHAR(500) DEFAULT NULL,
  images_json      JSON DEFAULT NULL,
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (brand_id)    REFERENCES brands(id) ON DELETE SET NULL,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- ========== NGƯỜI DÙNG ==========
CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  phone         VARCHAR(20)  DEFAULT NULL,
  address       VARCHAR(255) DEFAULT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  google_subject VARCHAR(255) DEFAULT NULL UNIQUE,
  role          ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  locked        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ========== GIẢM GIÁ SẢN PHẨM ==========
CREATE TABLE discounts (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  product_id       INT NOT NULL,
  name             VARCHAR(150) DEFAULT NULL,
  discount_type    ENUM('percent','fixed') NOT NULL DEFAULT 'percent',
  discount_value   INT UNSIGNED NOT NULL,
  discount_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
  original_price   INT UNSIGNED NOT NULL,
  sale_price       INT UNSIGNED NOT NULL,
  promo_tag        VARCHAR(150) DEFAULT NULL,
  starts_at        DATETIME DEFAULT NULL,
  ends_at          DATETIME DEFAULT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  note             VARCHAR(255) DEFAULT NULL,
  created_by       INT DEFAULT NULL,
  created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_discounts_product
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_discounts_created_by
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_discounts_product_active (product_id, is_active),
  INDEX idx_discounts_schedule (is_active, starts_at, ends_at)
);

-- ========== BANNER TRANG CHỦ ==========
CREATE TABLE banners (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  slug                  VARCHAR(100) NOT NULL UNIQUE,
  badge                 VARCHAR(100) NOT NULL,
  title                 VARCHAR(255) NOT NULL,
  subtitle              TEXT NOT NULL,
  image_url             VARCHAR(500) NOT NULL,
  cta_label             VARCHAR(100) NOT NULL DEFAULT 'Xem sản phẩm',
  product_id            INT DEFAULT NULL,
  secondary_cta_label  VARCHAR(100) DEFAULT NULL,
  highlight_note        VARCHAR(255) DEFAULT NULL,
  sort_order            SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  created_at            DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at            DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  INDEX idx_banners_active_order (is_active, sort_order)
);

-- ========== TIN TỨC CỬA HÀNG ==========
CREATE TABLE news_articles (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(255) NOT NULL,
  category    VARCHAR(100) NOT NULL DEFAULT 'Tin tức cửa hàng',
  summary     VARCHAR(500) NOT NULL,
  content     TEXT NOT NULL,
  cover_image VARCHAR(500) DEFAULT NULL,
  published   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_news_published_created (published, created_at)
);

-- ========== ĐÁNH GIÁ SẢN PHẨM ==========
CREATE TABLE product_reviews (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  user_id     INT NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  rating      TINYINT UNSIGNED NOT NULL,
  title       VARCHAR(150) NOT NULL,
  comment     TEXT NOT NULL,
  approved    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_product_review_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_product_reviews_product
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_product_reviews_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_product_reviews_public (product_id, approved, created_at),
  INDEX idx_product_reviews_admin (approved, created_at)
);

-- ========== ĐƠN HÀNG ==========
CREATE TABLE orders (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT DEFAULT NULL,
  customer_name  VARCHAR(100) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  address        VARCHAR(255) NOT NULL,
  total          INT UNSIGNED NOT NULL,
  shipping_fee   INT UNSIGNED NOT NULL DEFAULT 0,
  status         ENUM('pending','confirmed','shipping','done','cancelled')
                 NOT NULL DEFAULT 'pending',
  note           VARCHAR(500) DEFAULT NULL,
  idempotency_key CHAR(36) DEFAULT NULL,
  created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX uq_orders_user_idempotency
  ON orders(user_id, idempotency_key);

-- ========== CHI TIẾT ĐƠN ==========
CREATE TABLE order_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  order_id    INT NOT NULL,
  product_id  INT NOT NULL,
  quantity    INT UNSIGNED NOT NULL,
  unit_price  INT UNSIGNED NOT NULL,
  FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ========== TRẠNG THÁI GỬI HÓA ĐƠN EMAIL ==========
CREATE TABLE order_email_deliveries (
  order_id    INT PRIMARY KEY,
  status      ENUM('sending','sent','failed') NOT NULL,
  error_code  VARCHAR(100) DEFAULT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ========== GIỎ HÀNG THEO TÀI KHOẢN ==========
CREATE TABLE cart_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  product_id  INT NOT NULL,
  quantity    INT UNSIGNED NOT NULL DEFAULT 1,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cart_user_product (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ========== SẢN PHẨM YÊU THÍCH THEO TÀI KHOẢN ==========
CREATE TABLE wishlist_items (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  product_id  INT NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlist_user_product (user_id, product_id),
  FOREIGN KEY (user_id)    REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ========== HỘI TỨC HỖ TRỢ ==========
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

-- Index hỗ trợ tìm kiếm
CREATE INDEX idx_products_name     ON products(name);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_age      ON products(age_group);
CREATE INDEX idx_orders_user       ON orders(user_id);
CREATE INDEX idx_orders_status     ON orders(status);