-- Tạo bảng discounts quản lý chương trình giảm giá sản phẩm
CREATE TABLE IF NOT EXISTS discounts (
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

-- Đồng bộ các sản phẩm đang giảm giá sẵn vào bảng discounts (chỉ chèn khi chưa có)
INSERT INTO discounts (
  product_id, name, discount_type, discount_value, discount_percent,
  original_price, sale_price, promo_tag, is_active, note
)
SELECT
  p.id,
  COALESCE(NULLIF(p.promo_tag, ''), CONCAT('Giảm giá ', p.code)),
  'percent',
  COALESCE(
    NULLIF(p.discount_percent, 0),
    ROUND(((p.original_price - p.price) / p.original_price) * 100)
  ),
  COALESCE(
    NULLIF(p.discount_percent, 0),
    ROUND(((p.original_price - p.price) / p.original_price) * 100)
  ),
  CASE
    WHEN p.original_price IS NOT NULL AND p.original_price > p.price THEN p.original_price
    ELSE p.price
  END,
  p.price,
  NULLIF(p.promo_tag, ''),
  TRUE,
  'Tự động sao lưu từ dữ liệu sản phẩm hiện có'
FROM products p
WHERE (
  (p.discount_percent IS NOT NULL AND p.discount_percent > 0)
  OR (p.original_price IS NOT NULL AND p.original_price > p.price)
)
AND NOT EXISTS (
  SELECT 1 FROM discounts d WHERE d.product_id = p.id
);
