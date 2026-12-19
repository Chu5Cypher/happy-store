USE happystore;

CREATE TABLE IF NOT EXISTS banners (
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

UPDATE brands SET logo_url = '/images/Brand/lego.png'
WHERE name = 'BoldBrick' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/hotwheels.jpg'
WHERE name = 'SpeedCraft' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/gen356.png'
WHERE name = 'SmartMind' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/playdoh.jpg'
WHERE name = 'TinyJoy' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/nerf.png'
WHERE name = 'RoboLab' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/panini.png'
WHERE name = 'ArtPlay' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/rastar.png'
WHERE name = 'MiniTrack' AND (logo_url IS NULL OR logo_url = '');
UPDATE brands SET logo_url = '/images/Brand/gen356.png'
WHERE name = 'WonderCube' AND (logo_url IS NULL OR logo_url = '');

INSERT INTO banners
  (slug, badge, title, subtitle, image_url, cta_label, product_id,
   secondary_cta_label, highlight_note, sort_order, is_active)
SELECT 'featured-racing-car', 'HÀNG MỚI • MÔ HÌNH SƯU TẦM',
       'Khám Phá Thế Giới Xe Đua Sưu Tầm',
       'Mô hình chi tiết sắc nét, lựa chọn nổi bật cho bé và góc trưng bày của bạn.',
       '/images/hotwheels-FerrariSF90.jpg', 'Xem sản phẩm', p.id,
       'Khám phá thêm', 'Mẫu xe sưu tầm đang được yêu thích', 1, TRUE
FROM products p WHERE p.code = 'MHSP001'
ON DUPLICATE KEY UPDATE badge = VALUES(badge), title = VALUES(title),
  subtitle = VALUES(subtitle), image_url = VALUES(image_url),
  cta_label = VALUES(cta_label), product_id = VALUES(product_id),
  secondary_cta_label = VALUES(secondary_cta_label),
  highlight_note = VALUES(highlight_note), sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);

INSERT INTO banners
  (slug, badge, title, subtitle, image_url, cta_label, product_id,
   secondary_cta_label, highlight_note, sort_order, is_active)
SELECT 'creative-building-set', 'LẮP GHÉP & TƯ DUY',
       'Lắp Ghép Thế Giới Sáng Tạo Của Riêng Bé',
       'Khám phá những bộ lắp ghép giúp rèn luyện tư duy không gian và khả năng sáng tạo.',
       '/images/lego-tauvutru.jpg', 'Xem bộ lắp ghép', p.id,
       'Xem sản phẩm mới', 'Bộ lắp ghép 480 chi tiết', 2, TRUE
FROM products p WHERE p.code = 'LGSP001'
ON DUPLICATE KEY UPDATE badge = VALUES(badge), title = VALUES(title),
  subtitle = VALUES(subtitle), image_url = VALUES(image_url),
  cta_label = VALUES(cta_label), product_id = VALUES(product_id),
  secondary_cta_label = VALUES(secondary_cta_label),
  highlight_note = VALUES(highlight_note), sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);

INSERT INTO banners
  (slug, badge, title, subtitle, image_url, cta_label, product_id,
   secondary_cta_label, highlight_note, sort_order, is_active)
SELECT 'smart-play-cube', 'THỬ THÁCH TƯ DUY',
       'Chơi Vui Mỗi Ngày Cùng Đồ Chơi Trí Tuệ',
       'Những trò chơi thú vị giúp bé luyện sự tập trung, phản xạ và tư duy logic.',
       '/images/gen356-rubix3x3-maglev.jpg', 'Khám phá sản phẩm', p.id,
       'Xem thêm đồ chơi', 'Khám phá bộ sưu tập Rubik', 3, TRUE
FROM products p WHERE p.code = 'TTSP003'
ON DUPLICATE KEY UPDATE badge = VALUES(badge), title = VALUES(title),
  subtitle = VALUES(subtitle), image_url = VALUES(image_url),
  cta_label = VALUES(cta_label), product_id = VALUES(product_id),
  secondary_cta_label = VALUES(secondary_cta_label),
  highlight_note = VALUES(highlight_note), sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);
