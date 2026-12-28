-- HappyStore – dữ liệu mẫu
USE happystore;

-- ========== DANH MỤC ==========
INSERT INTO categories (code, name, description) VALUES
('MH', 'Mô hình & Xe',       'Xe mô hình, siêu xe, đường đua'),
('LG', 'Lắp ghép',           'Lego, nam châm, khối xây dựng'),
('TT', 'Tư duy & Rubik',     'Rubik, cờ, mê cung logic'),
('BB', 'Đồ chơi bé',         'Đồ chơi an toàn cho trẻ 1–3 tuổi'),
('NR', 'Nerf & Bắn',         'Súng Nerf, đạn xốp'),
('PD', 'Play-Doh & Đất nặn', 'Đất nặn, máy làm kem'),
('PK', 'Pokémon & Thẻ',      'Thẻ bài Pokémon TCG');

-- ========== THƯƠNG HIỆU ==========
INSERT INTO brands (name, logo_url) VALUES
('BoldBrick',   '/images/Brand/lego.png'),
('SpeedCraft',  '/images/Brand/hotwheels.jpg'),
('SmartMind',   NULL),
('TinyJoy',     NULL),
('RoboLab',     NULL),
('ArtPlay',     NULL),
('MiniTrack',   '/images/Brand/rastar.png'),
('WonderCube',  '/images/Brand/gen356.png'),
('Hasbro Nerf', '/images/Brand/nerf.png'),
('Play-Doh',    '/images/Brand/playdoh.jpg'),
('Pokémon TCG', '/images/Brand/pokemontcg.png'),
('Rastar',      '/images/Brand/rastar.png'),
('Hot Wheels',  '/images/Brand/hotwheels.jpg');

UPDATE brands SET logo_url = '/images/Brand/lego.png' WHERE name = 'BoldBrick';
UPDATE brands SET logo_url = '/images/Brand/hotwheels.jpg' WHERE name = 'SpeedCraft';
UPDATE brands SET logo_url = '/images/Brand/gen356.png' WHERE name = 'SmartMind';
UPDATE brands SET logo_url = '/images/Brand/playdoh.jpg' WHERE name = 'TinyJoy';
UPDATE brands SET logo_url = '/images/Brand/nerf.png' WHERE name = 'RoboLab';
UPDATE brands SET logo_url = '/images/Brand/panini.png' WHERE name = 'ArtPlay';
UPDATE brands SET logo_url = '/images/Brand/rastar.png' WHERE name = 'MiniTrack';
UPDATE brands SET logo_url = '/images/Brand/gen356.png' WHERE name = 'WonderCube';
UPDATE brands SET logo_url = '/images/Brand/nerf.png' WHERE name = 'Hasbro Nerf';
UPDATE brands SET logo_url = '/images/Brand/playdoh.jpg' WHERE name = 'Play-Doh';
UPDATE brands SET logo_url = '/images/Brand/pokemontcg.png' WHERE name = 'Pokémon TCG';

-- ========== SẢN PHẨM ==========
INSERT INTO products
  (code, name, brand_id, category_id, price, original_price, discount_percent,
   promo_tag, description, stock, is_new, is_hot, age_group, min_age, max_age,
   image_url, images_json)
VALUES
-- 1-3 tuổi
('BBSP001', 'Bộ Xếp Tháp Silicon Mềm Chống Va Đập Cho Bé', 4, 4,
  160000, 200000, 20, 'Ưu đãi cố định 20%',
  'Tháp silicon mềm, an toàn cho bé tập cầm nắm và xếp chồng.', 20, FALSE, FALSE, '1-3', 1, 3,
  '/images/playdoh-dogcare.jpg', JSON_ARRAY('/images/playdoh-dogcare.jpg')),

('BBSP002', 'Xe Tập Đi Gỗ Bo Tròn Kèm Bảng Hoạt Hình', 4, 4,
  380000, 420000, NULL, 'Bo góc an toàn cho bé',
  'Xe tập đi gỗ bo góc, có bảng hoạt hình vui nhộn.', 9, TRUE, FALSE, '1-3', 1, 3,
  '/images/playdoh-maylamkem.jpg', JSON_ARRAY('/images/playdoh-maylamkem.jpg')),

('BBSP003', 'Bộ Trống Gõ Nhịp Điệu Âm Thanh Vui Nhộn', 6, 4,
  215000, NULL, NULL, 'Rèn cảm thụ âm thanh',
  'Bộ trống nhỏ giúp bé làm quen nhịp điệu và âm thanh.', 15, FALSE, TRUE, '1-3', 2, 3,
  '/images/playdoh-dogcare.jpg', JSON_ARRAY('/images/playdoh-dogcare.jpg')),

('MHSP001', 'Mô Hình Xe Đua Sưu Tầm Bản Giới Hạn MHSP001', 2, 1,
  299000, 349000, NULL, 'Quà tặng sticker sưu tầm',
  'Mô hình xe đua sưu tầm bản giới hạn, chi tiết sắc nét.', 12, TRUE, TRUE, '1-3', 1, 3,
  '/images/hotwheels-FerrariSF90.jpg',
  JSON_ARRAY('/images/hotwheels-FerrariSF90.jpg', '/images/Hotwheels-BNWM4GT3.jpg')),

-- 3-6 tuổi
('LGSP001', 'Bộ Lắp Ghép Sáng Tạo Trạm Vũ Trụ 480 Chi Tiết', 1, 2,
  459000, 599000, NULL, 'Giảm sâu cuối tuần',
  'Bộ lắp ghép trạm vũ trụ 480 chi tiết, phát triển tư duy không gian.', 7, TRUE, TRUE, '3-6', 3, 6,
  '/images/lego-tauvutru.jpg',
  JSON_ARRAY('/images/lego-tauvutru.jpg', '/images/subimages/sub-lego-tauvutru.jpg', '/images/subimages/sub-lego-tauvutru-2.jpg')),

('TTSP001', 'Bộ Cờ Tư Duy Logic & Phản Xạ Nhanh Cho Bé', 3, 3,
  240000, 300000, 20, 'Ưu đãi cố định 20%',
  'Cờ tư duy logic giúp rèn phản xạ và khả năng suy luận.', 0, FALSE, FALSE, '3-6', 4, 6,
  '/images/gen356-rubix3x3-maglev.jpg', JSON_ARRAY('/images/gen356-rubix3x3-maglev.jpg')),

('LGSP002', 'Bộ Khối Nam Châm Ghép Hình 2D/3D 96 Miếng', 8, 2,
  329000, 389000, NULL, 'Tặng kèm sách mẫu',
  'Khối nam châm 96 miếng, ghép được cả 2D và 3D.', 14, TRUE, TRUE, '3-6', 3, 6,
  '/images/lego-ferrari.jpg',
  JSON_ARRAY('/images/lego-ferrari.jpg', '/images/subimages/sub-lego-ferrari.jpg')),

('TTSP002', 'Bảng Ghép Chữ & Đếm Số Nam Châm Hai Mặt', 3, 3,
  179000, NULL, NULL, 'Chuẩn bị vào lớp 1',
  'Bảng nam châm hai mặt: chữ cái và số đếm.', 18, FALSE, FALSE, '3-6', 4, 6,
  '/images/gen356-rubix3x3-v100maglev.jpg', JSON_ARRAY('/images/gen356-rubix3x3-v100maglev.jpg')),

-- 6-12 tuổi
('MHSP002', 'Mô Hình Xe Địa Hình Off-Road Tỷ Lệ 1:18', 7, 1,
  120000, 150000, 20, 'Ưu đãi cố định 20%',
  'Xe địa hình tỷ lệ 1:18, chi tiết cao, sưu tầm.', 11, FALSE, TRUE, '6-12', 6, 12,
  '/images/rastar-lamborghinihuracan.jpg',
  JSON_ARRAY('/images/rastar-lamborghinihuracan.jpg', '/images/subimages/sub-rastar-lamborghinihuracan.jpg')),

('LGSP003', 'Bộ Lắp Ráp Robot Khám Phá 620 Chi Tiết', 5, 2,
  540000, 620000, NULL, 'Hàng mới về kho',
  'Robot khám phá 620 chi tiết, lắp ráp theo hướng dẫn.', 6, TRUE, TRUE, '6-12', 7, 12,
  '/images/lego-ferrari.jpg',
  JSON_ARRAY('/images/lego-ferrari.jpg', '/images/subimages/sub-lego-ferrari-2.jpg')),

('TTSP003', 'Rubiks SpeedCube 3x3 Nam Châm Chống Kẹt', 8, 3,
  195000, NULL, NULL, 'Luyện tốc độ tay & mắt',
  'SpeedCube 3x3 nam châm, xoay mượt, chống kẹt.', 25, FALSE, FALSE, '6-12', 6, 12,
  '/images/gen356-rubix3x3-maglev.jpg',
  JSON_ARRAY('/images/gen356-rubix3x3-maglev.jpg', '/images/subimages/sub-gen356-maglev-2.jpg', '/images/subimages/sub-gen356-maglev-3.jpg')),

('MHSP003', 'Đường Đua Đôi Mini Lắp Ghép Có Đèn LED', 7, 1,
  410000, 460000, NULL, 'Chơi đôi cực vui',
  'Đường đua đôi mini có đèn LED, lắp ghép linh hoạt.', 8, TRUE, FALSE, '6-12', 8, 12,
  '/images/rastar-xedieukhien-fera.jpg',
  JSON_ARRAY('/images/rastar-xedieukhien-fera.jpg', '/images/subimages/sub-rastar-ferrari.jpg')),

-- 12+ tuổi
('MHSP004', 'Mô Hình Siêu Xe Thể Thao Hợp Kim Đúc', 2, 1,
  400000, 500000, 20, 'Ưu đãi cố định 20%',
  'Siêu xe thể thao hợp kim đúc, sưu tầm cao cấp.', 5, FALSE, TRUE, '12+', 12, 99,
  '/images/hotwheels-FerrariSF90.jpg',
  JSON_ARRAY('/images/hotwheels-FerrariSF90.jpg', '/images/Hotwheels-BNWM4GT3.jpg')),

('LGSP004', 'Mô Hình Kiến Trúc Phố Cổ 1.250 Mảnh Ghép', 1, 2,
  780000, 890000, NULL, 'Trưng bày góc bàn làm việc',
  'Mô hình phố cổ 1250 mảnh, phù hợp trưng bày.', 4, TRUE, TRUE, '12+', 12, 99,
  '/images/lego-tauvutru.jpg',
  JSON_ARRAY('/images/lego-tauvutru.jpg', '/images/subimages/sub-lego-tauvutru-3.jpg')),

('TTSP004', 'Bộ Mê Cung Logic 3D Thử Thách 120 Cấp Độ', 3, 3,
  265000, NULL, NULL, 'Thử thách tư duy không gian',
  'Mê cung logic 3D với 120 cấp độ tăng dần.', 13, FALSE, FALSE, '12+', 12, 99,
  '/images/gen356-rubix3x3-v100maglev.jpg',
  JSON_ARRAY('/images/gen356-rubix3x3-v100maglev.jpg', '/images/subimages/sub-gen356-v100.jpg')),

('MHSP005', 'Mô Hình Phi Thuyền Sưu Tầm Phiên Bản Đen Vàng', 5, 1,
  650000, 720000, NULL, 'Đánh số từng hộp sưu tầm',
  'Phi thuyền sưu tầm phiên bản đen-vàng, đánh số giới hạn.', 3, TRUE, FALSE, '12+', 14, 99,
  '/images/Nerf-Hasbro.jpg',
  JSON_ARRAY('/images/Nerf-Hasbro.jpg', '/images/nerf-nernseries.jpg')),

-- Thêm sản phẩm khớp ảnh thật
('NRSP001', 'Súng Nerf N-Strike Elite Series', 9, 5,
  450000, 520000, NULL, 'Hàng chính hãng Hasbro',
  'Súng Nerf N-Strike Elite, đạn xốp an toàn.', 10, TRUE, TRUE, '6-12', 8, 14,
  '/images/nerf-nernseries.jpg',
  JSON_ARRAY('/images/nerf-nernseries.jpg', '/images/subimages/sub-nerf-hasbro-2.jpg', '/images/Nerf-Hasbro.jpg')),

('PDSP001', 'Play-Doh Máy Làm Kem Vui Nhộn', 10, 6,
  289000, 350000, NULL, 'Kèm 4 màu đất nặn',
  'Máy làm kem Play-Doh, kèm đất nặn nhiều màu.', 16, FALSE, TRUE, '3-6', 3, 8,
  '/images/playdoh-maylamkem.jpg', JSON_ARRAY('/images/playdoh-maylamkem.jpg')),

('PKSP001', 'Bộ Thẻ Pokémon Chaos Rising Booster', 11, 7,
  125000, NULL, NULL, 'Hàng nhập khẩu',
  'Booster pack Pokémon Chaos Rising, sưu tầm thẻ hiếm.', 30, TRUE, FALSE, '6-12', 6, 99,
  '/images/pokemon-chaosrising.jpg', JSON_ARRAY('/images/pokemon-chaosrising.jpg')),

('PKSP002', 'Bộ Thẻ Pokémon Delta Reign', 11, 7,
  135000, NULL, NULL, 'Phiên bản mới',
  'Bộ thẻ Pokémon Delta Reign mới nhất.', 22, TRUE, TRUE, '6-12', 6, 99,
  '/images/pokemon-deltareign.jpg', JSON_ARRAY('/images/pokemon-deltareign.jpg'));

-- ========== BANNER TRANG CHỦ ==========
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
         '/images/banners/hot-wheels-bmw-m4-gt3.png' AS image_url,
         'Xem sản phẩm' AS cta_label, 'Khám phá thêm' AS secondary_cta_label,
         'Hot Wheels BMW M4 GT3' AS highlight_note, 1 AS sort_order,
         'MHSP001' AS product_code
  UNION ALL
  SELECT 'featured-playdoh-icecream', 'PLAY-DOH • SÁNG TẠO',
         'Tự Tay Làm Kem Đầy Sắc Màu',
         'Bộ máy làm kem Play-Doh cho bé thỏa sức sáng tạo và vui chơi.',
         '/images/banners/play-doh-ice-cream.png',
         'Xem sản phẩm', 'Khám phá thêm',
         'Máy làm kem Play-Doh', 2, 'PDSP001'
  UNION ALL
  SELECT 'featured-pokemon-chaos-rising', 'POKÉMON • SƯU TẦM',
         'Khám Phá Bộ Thẻ Pokémon Chaos Rising',
         'Bộ thẻ Pokémon chính hãng dành cho người chơi và nhà sưu tầm.',
         '/images/banners/pokemon-chaos-rising.png',
         'Xem sản phẩm', 'Khám phá thêm',
         'Pokémon Chaos Rising', 3, 'PKSP001'
  UNION ALL
  SELECT 'featured-rastar-ferrari', 'RASTAR • XE ĐIỀU KHIỂN',
         'Trải Nghiệm Ferrari Điều Khiển Từ Xa',
         'Khám phá mẫu Ferrari Rastar nổi bật dành cho những giờ vui chơi tốc độ.',
         '/images/banners/rastar-ferrari.png',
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

UPDATE banners
SET is_active = FALSE
WHERE slug IN ('creative-building-set', 'smart-play-cube');

-- ========== TIN TỨC CỬA HÀNG ==========
INSERT INTO news_articles (title, category, summary, content, published) VALUES
('Bộ sưu tập xe mô hình & lắp ghép mới cập bến tháng này',
 'Hàng mới',
 'Khám phá các mẫu mô hình và bộ xếp hình mới tại HappyStore.',
 'HappyStore vừa cập nhật các mẫu mô hình kim loại và bộ xếp hình sáng tạo. Vui lòng xem danh sách sản phẩm để biết tình trạng hàng và thông tin chi tiết.',
 TRUE),
('Cẩm nang chọn đồ chơi phát triển tư duy theo từng độ tuổi',
  'Cẩm nang cho bé',
  'Một số gợi ý chọn đồ chơi phù hợp theo từng giai đoạn phát triển.',
  'Khi chọn đồ chơi, hãy kiểm tra độ tuổi khuyến nghị, vật liệu, kích thước chi tiết và hướng dẫn sử dụng của nhà sản xuất. Chọn sản phẩm phù hợp với khả năng và sự quan tâm của trẻ.',
  TRUE);

-- ========== NGƯỜI DÙNG ==========
INSERT INTO users (id, full_name, email, phone, address, password_hash, role, locked) VALUES
(1, 'Admin HappyStore', 'admin@happystore.vn', '0900000001', 'Hà Nội',
  '$2b$10$e0nxcakTc6NcZmbVAAtDNuRSz7Da9UFeYSutxbCljshYyvUhphLse', 'admin', FALSE),
(2, 'Nguyễn Thị Lan', 'lan@example.com', '0900000002', 'Hồ Chí Minh',
  '$2b$10$e0nxcakTc6NcZmbVAAtDNuRSz7Da9UFeYSutxbCljshYyvUhphLse', 'customer', FALSE),
(3, 'Tran Minh', 'minh@example.com', '0900000003', 'Đà Nẵng',
  '$2b$10$e0nxcakTc6NcZmbVAAtDNuRSz7Da9UFeYSutxbCljshYyvUhphLse', 'customer', FALSE);

-- ========== GIẢM GIÁ ==========
INSERT INTO discounts
  (product_id, name, discount_type, discount_value, discount_percent,
   original_price, sale_price, promo_tag, starts_at, ends_at, is_active,
   note, created_by)
SELECT p.id, 'Giảm giá cuối mùa', 'percent', 20, 20, 150000, 120000,
       'Ưu đãi cố định 20%', '2026-12-01 00:00:00', '2026-12-31 23:59:59',
       TRUE, 'Duyệt trước khi lên web', 1
FROM products p WHERE p.code = 'MHSP002';

INSERT INTO discounts
  (product_id, name, discount_type, discount_value, discount_percent,
   original_price, sale_price, promo_tag, starts_at, ends_at, is_active,
   note, created_by)
SELECT p.id, 'Ưu đãi cho trẻ nhỏ', 'fixed', 20000, 0, 240000, 220000,
       'Tặng kèm sách mẫu', '2026-12-10 00:00:00', '2027-01-10 23:59:59',
       TRUE, 'Giảm 20.000đ cho đơn hàng đầu', 1
FROM products p WHERE p.code = 'TTSP001';

-- ========== ĐƠN HÀNG ==========
INSERT INTO orders
  (id, user_id, customer_name, phone, address, total, shipping_fee, status,
   note, created_at)
VALUES
(1, 2, 'Nguyễn Thị Lan', '0900000002', 'Hồ Chí Minh', 917000, 30000, 'confirmed',
  'Giao giờ hành chính', '2026-12-10 09:15:00'),
(2, 3, 'Tran Minh', '0900000003', 'Đà Nẵng', 645000, 0, 'pending',
  NULL, '2026-12-20 14:40:00'),
(3, 2, 'Nguyễn Thị Lan', '0900000002', 'Hồ Chí Minh', 780000, 30000, 'done',
  'Đã nhận hàng', '2026-11-20 11:00:00');

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
VALUES
(1, (SELECT id FROM products WHERE code = 'MHSP001'), 2, 299000),
(1, (SELECT id FROM products WHERE code = 'PDSP001'), 1, 289000),
(2, (SELECT id FROM products WHERE code = 'TTSP003'), 1, 195000),
(2, (SELECT id FROM products WHERE code = 'NRSP001'), 1, 450000),
(3, (SELECT id FROM products WHERE code = 'LGSP004'), 1, 780000);

-- ========== ĐÁNH GIÁ ==========
INSERT INTO product_reviews
  (product_id, user_id, author_name, rating, title, comment, approved, created_at)
VALUES
((SELECT id FROM products WHERE code = 'MHSP001'), 2, 'Nguyễn Thị Lan', 5,
  'Rất tốt', 'Mô hình đẹp, chi tiết sắc nét, đóng gói cẩn thận.', TRUE, '2026-12-11 08:30:00'),
((SELECT id FROM products WHERE code = 'PDSP001'), 2, 'Nguyễn Thị Lan', 4,
  'Hay cho bé', 'Máy làm kem dễ dùng, bé thích lắm.', TRUE, '2026-12-12 19:00:00'),
((SELECT id FROM products WHERE code = 'TTSP003'), 3, 'Tran Minh', 5,
  'Xoay mượt', 'SpeedCube nhanh, chống kẹt tốt.', TRUE, '2026-12-21 10:20:00'),
((SELECT id FROM products WHERE code = 'LGSP004'), 3, 'Tran Minh', 4,
  'Xây đẹp', 'Mảnh ghép nhiều nhưng hướng dẫn rõ ràng.', FALSE, '2026-12-22 16:45:00');

-- ========== GIỎ HÀNG & YÊU THÍCH ==========
INSERT INTO cart_items (user_id, product_id, quantity)
VALUES
(1, (SELECT id FROM products WHERE code = 'LGSP001'), 1),
(2, (SELECT id FROM products WHERE code = 'MHSP003'), 2),
(3, (SELECT id FROM products WHERE code = 'PKSP002'), 3);

INSERT INTO wishlist_items (user_id, product_id)
VALUES
(1, (SELECT id FROM products WHERE code = 'TTSP002')),
(2, (SELECT id FROM products WHERE code = 'NRSP001')),
(3, (SELECT id FROM products WHERE code = 'PKSP001'));

-- ========== HỘI TỨC HỖ TRỢ ==========
INSERT INTO support_messages (user_id, sender_role, topic, body) VALUES
(2, 'customer', 'Đơn hàng #1', 'Khi nào đơn hàng được giao?'),
(2, 'admin', 'Đơn hàng #1', 'Đơn hàng đang ở trạng thái xác nhận, sắp chuyển giao.'),
(3, 'customer', 'Hàng về kho', 'Sản phẩm LGSP004 còn hàng không?');