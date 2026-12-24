USE happystore;

CREATE TABLE IF NOT EXISTS news_articles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'Tin tức cửa hàng',
  summary VARCHAR(500) NOT NULL,
  content TEXT NOT NULL,
  cover_image VARCHAR(500) DEFAULT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_news_published_created (published, created_at)
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  user_id INT NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  comment TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_product_review_rating CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT fk_product_reviews_product
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_product_reviews_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_product_reviews_public (product_id, approved, created_at),
  INDEX idx_product_reviews_admin (approved, created_at)
);

INSERT INTO news_articles (title, category, summary, content, published)
SELECT
  'Bộ sưu tập xe mô hình & lắp ghép mới cập bến tháng này',
  'Hàng mới',
  'Khám phá các mẫu mô hình và bộ xếp hình mới tại HappyStore.',
  'HappyStore vừa cập nhật các mẫu mô hình kim loại và bộ xếp hình sáng tạo. Vui lòng xem danh sách sản phẩm để biết tình trạng hàng và thông tin chi tiết.',
  TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM news_articles
  WHERE title = 'Bộ sưu tập xe mô hình & lắp ghép mới cập bến tháng này'
);

INSERT INTO news_articles (title, category, summary, content, published)
SELECT
  'Cẩm nang chọn đồ chơi phát triển tư duy theo từng độ tuổi',
  'Cẩm nang cho bé',
  'Một số gợi ý chọn đồ chơi phù hợp theo từng giai đoạn phát triển.',
  'Khi chọn đồ chơi, hãy kiểm tra độ tuổi khuyến nghị, vật liệu, kích thước chi tiết và hướng dẫn sử dụng của nhà sản xuất. Chọn sản phẩm phù hợp với khả năng và sự quan tâm của trẻ.',
  TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM news_articles
  WHERE title = 'Cẩm nang chọn đồ chơi phát triển tư duy theo từng độ tuổi'
);
