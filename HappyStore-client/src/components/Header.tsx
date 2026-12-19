// #region Imports & Types
import { useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { AuthMode } from '../pages/AuthPage';
import { useAuth } from '../hooks/useAuth';

export type NavSection =
  | 'home'
  | 'products'
  | 'promotions'
  | 'new'
  | 'news'
  | 'about';

interface HeaderProps {
  storeName?: string;
  tagline?: string;
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  cartCount: number;
  onOpenCart: () => void;
  cartIconSrc?: string;
  onOpenAuth: (mode: AuthMode) => void;
}

const NAV_ITEMS: { key: NavSection; label: string }[] = [
  { key: 'home', label: 'Trang chủ' },
  { key: 'products', label: 'Sản phẩm' },
  { key: 'promotions', label: 'Khuyến mãi' },
  { key: 'new', label: 'Hàng mới' },
  { key: 'news', label: 'Tin tức' },
  { key: 'about', label: 'Giới thiệu' },
];
// #endregion

// #region Header Component
export function Header({
  storeName = 'HappyStore',
  tagline = 'Đồ chơi an toàn & sáng tạo cho bé',
  activeNav,
  onSelectNav,
  cartCount,
  onOpenCart,
  cartIconSrc = '/images/icons/shopping-store.png',
  onOpenAuth,
}: HeaderProps) {
  const [iconError, setIconError] = useState(false);
  const location = useLocation();
  const { user: currentUser, logout } = useAuth();
  const isAdminRoute = location.pathname.startsWith('/admin');

  const handleBrandKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectNav('home');
    }
  };

  const userInitial = currentUser?.fullName?.trim().charAt(0).toUpperCase() || 'U';
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header className="site-header site-header--visible">
      <div className="site-header__inner">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelectNav('home')}
          onKeyDown={handleBrandKeyDown}
          className="site-header__brand--clickable"
          aria-label={`Về trang chủ ${storeName}`}
        >
          <div className="site-header__title">{storeName}</div>
          <div className="site-header__tagline">{tagline}</div>
        </div>

        <nav className="site-header__nav" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const isActive = !isAdminRoute && activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectNav(item.key)}
                className={`site-header__nav-btn ${
                  isActive ? 'site-header__nav-btn--active' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="site-header__actions">
          {currentUser ? (
            <div className="site-header__user-box">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="site-header__auth-btn site-header__admin-btn"
                  aria-current={isAdminRoute ? 'page' : undefined}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    minHeight: 36,
                    padding: '0 14px',
                    background: isAdminRoute ? '#1e293b' : '#fef08a',
                    color: isAdminRoute ? '#fef08a' : '#1e293b',
                    border: '2px solid #1e293b',
                    boxShadow: '2px 2px 0 #1e293b',
                    borderRadius: 10,
                    fontWeight: 800,
                    fontSize: 13,
                    lineHeight: 1,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap',
                    alignSelf: 'center',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      lineHeight: 1,
                    }}
                  >
                    ⚙️
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      lineHeight: 1,
                    }}
                  >
                    Trang Admin
                  </span>
                </Link>
              )}

              <div
                className="site-header__user-pill"
                title={currentUser.email}
              >
                <span className="site-header__user-avatar">{userInitial}</span>
                <span className="site-header__user-name">
                  {currentUser.fullName}
                </span>
              </div>
              <Link
                to="/my-orders"
                className="site-header__auth-btn site-header__auth-btn--orders"
                aria-current={location.pathname === '/my-orders' ? 'page' : undefined}
              >
                Đơn hàng
              </Link>
              <button
                type="button"
                onClick={logout}
                className="site-header__auth-btn site-header__auth-btn--logout"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="site-header__auth-group">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="site-header__auth-btn"
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="site-header__auth-btn site-header__auth-btn--register"
              >
                Đăng ký
              </button>
            </div>
          )}

          <button
            type="button"
            data-cart-target="true"
            onClick={onOpenCart}
            className="site-header__cart-btn"
            aria-label={`Giỏ hàng, đang có ${cartCount} sản phẩm`}
          >
            {!iconError && cartIconSrc && (
              <img
                src={cartIconSrc}
                alt="Giỏ hàng"
                className="site-header__cart-icon"
                onError={() => setIconError(true)}
              />
            )}
            <span>Giỏ hàng</span>
            <span className="site-header__cart-badge">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
// #endregion