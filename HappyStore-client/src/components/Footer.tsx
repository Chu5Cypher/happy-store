import type { NavSection } from './Header';

interface FooterProps {
  storeName?: string;
  tagline?: string;
  onSelectNav?: (nav: NavSection) => void;
  onSelectCategoryCode?: (code: string) => void;
}

const QUICK_LINKS: { key: NavSection; label: string }[] = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'products', label: 'Sản phẩm' },
  { key: 'promotions', label: 'Khuyến mãi' },
  { key: 'new', label: 'Hàng mới' },
  { key: 'about', label: 'Giới thiệu' },
];

const CATEGORY_LINKS: { code: string; label: string }[] = [
  { code: 'MH', label: 'Mô hình & Xe (MH)' },
  { code: 'LG', label: 'Lắp ghép & Xếp hình (LG)' },
  { code: 'TT', label: 'Đồ chơi trí tuệ (TT)' },
  { code: 'BB', label: 'Đồ chơi cho bé (BB)' },
];

export function Footer({
  storeName = 'HappyStore',
  tagline = 'Đồ chơi an toàn, sáng tạo & sưu tầm cho mọi lứa tuổi.',
  onSelectNav,
  onSelectCategoryCode,
}: FooterProps) {
  const handleNavClick = (nav: NavSection) => {
    onSelectNav?.(nav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryClick = (code: string) => {
    onSelectCategoryCode?.(code);
    onSelectNav?.('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__grid">
          {/* Cột 1: Thương hiệu */}
          <div className="site-footer__col site-footer__col--brand">
            <div className="site-footer__logo">{storeName}</div>
            <p className="site-footer__desc">{tagline}</p>
            <div className="site-footer__badges">
              <span className="site-footer__tag">An toàn cho bé</span>
              <span className="site-footer__tag">Mã chuẩn sưu tầm</span>
            </div>
          </div>

          {/* Cột 2: Điều hướng */}
          <div className="site-footer__col">
            <h3 className="site-footer__heading">Khám phá</h3>
            <ul className="site-footer__list">
              {QUICK_LINKS.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.key)}
                    className="site-footer__link-btn"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 3: Danh mục đồ chơi */}
          <div className="site-footer__col">
            <h3 className="site-footer__heading">Danh mục nổi bật</h3>
            <ul className="site-footer__list">
              {CATEGORY_LINKS.map((cat) => (
                <li key={cat.code}>
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat.code)}
                    className="site-footer__link-btn"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Cột 4: Liên hệ */}
          <div className="site-footer__col">
            <h3 className="site-footer__heading">Hỗ trợ & Liên hệ</h3>
            <ul className="site-footer__contact-list">
              <li>Hotline: 0909 123 456</li>
              <li>Email: cskh@happystore.vn</li>
              <li>Giờ mở cửa: 08:30 – 21:00</li>
              <li>Địa chỉ: Quận 1, TP. Hồ Chí Minh</li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>
            © {new Date().getFullYear()} {storeName}. All rights reserved.
          </span>
          <span className="site-footer__bottom-note">
            Bold Play Edition • Đồ chơi chất lượng cao
          </span>
        </div>
      </div>
    </footer>
  );
}