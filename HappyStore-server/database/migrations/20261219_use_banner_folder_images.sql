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

UPDATE banners
SET is_active = FALSE
WHERE slug IN ('creative-building-set', 'smart-play-cube');

INSERT INTO banners
  (slug, badge, title, subtitle, image_url, cta_label, product_id,
   secondary_cta_label, highlight_note, sort_order, is_active)
SELECT banner_data.slug, banner_data.badge, banner_data.title,
       banner_data.subtitle, banner_data.image_url, banner_data.cta_label,
       p.id, banner_data.secondary_cta_label, banner_data.highlight_note,
       banner_data.sort_order, TRUE
FROM (
  SELECT 'featured-racing-car' AS slug, 'HOT WHEELS • XE ĐUA' AS badge,
         'Chinh Phục Đường Đua Cùng BMW M4 GT3' AS title,
         'Mô hình xe đua Hot Wheels chi tiết sắc nét dành cho người yêu tốc độ.' AS subtitle,
         '/images/banner/banner-hotwheel-BNW.png' AS image_url,
         'Xem sản phẩm' AS cta_label, 'Khám phá thêm' AS secondary_cta_label,
         'Hot Wheels BMW M4 GT3' AS highlight_note, 1 AS sort_order,
         'MHSP001' AS product_code
  UNION ALL
  SELECT 'featured-playdoh-icecream', 'PLAY-DOH • SÁNG TẠO',
         'Tự Tay Làm Kem Đầy Sắc Màu',
         'Bộ máy làm kem Play-Doh cho bé thỏa sức sáng tạo và vui chơi.',
         '/images/banner/banner-playdoh-icream.png',
         'Xem sản phẩm', 'Khám phá thêm',
         'Máy làm kem Play-Doh', 2, 'PDSP001'
  UNION ALL
  SELECT 'featured-pokemon-chaos-rising', 'POKÉMON • SƯU TẦM',
         'Khám Phá Bộ Thẻ Pokémon Chaos Rising',
         'Bộ thẻ Pokémon chính hãng dành cho người chơi và nhà sưu tầm.',
         '/images/banner/banner-pokemon-chaosrising.png',
         'Xem sản phẩm', 'Khám phá thêm',
         'Pokémon Chaos Rising', 3, 'PKSP001'
  UNION ALL
  SELECT 'featured-rastar-ferrari', 'RASTAR • XE ĐIỀU KHIỂN',
         'Trải Nghiệm Ferrari Điều Khiển Từ Xa',
         'Khám phá mẫu Ferrari Rastar nổi bật dành cho những giờ vui chơi tốc độ.',
         '/images/banner/banner-ragstar-ferrari.png',
         'Xem sản phẩm', 'Khám phá thêm',
         'Ferrari Rastar', 4, 'MHSP003'
) AS banner_data
JOIN products p ON p.code = banner_data.product_code
ON DUPLICATE KEY UPDATE badge = VALUES(badge), title = VALUES(title),
  subtitle = VALUES(subtitle), image_url = VALUES(image_url),
  cta_label = VALUES(cta_label), product_id = VALUES(product_id),
  secondary_cta_label = VALUES(secondary_cta_label),
  highlight_note = VALUES(highlight_note), sort_order = VALUES(sort_order),
  is_active = VALUES(is_active);
