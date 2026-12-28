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
  onLogout?: () => void;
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
  onLogout,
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
                  className={`site-header__auth-btn site-header__admin-btn${
                    isAdminRoute ? ' site-header__admin-btn--active' : ''
                  }`}
                  aria-current={isAdminRoute ? 'page' : undefined}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  <span>Trang Admin</span>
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
                onClick={onLogout ?? logout}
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