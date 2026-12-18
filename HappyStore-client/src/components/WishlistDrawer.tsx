// #region Imports & Types
import { useEffect } from 'react';
import {
  getDiscountPercent,
  ProductCard,
  type AddToCartHandler,
  type ProductItem,
} from './ProductCard';
import './WishlistDrawer.css';

interface WishlistDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  products: ProductItem[];
  wishlistIds: (number | string)[];
  onToggleWishlist: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onClearWishlist?: () => void;
}

function formatPriceVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}
// #endregion

// #region WishlistDrawer Component
export function WishlistDrawer({
  isOpen,
  onToggleOpen,
  onClose,
  products,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onClearWishlist,
}: WishlistDrawerProps) {
  const likedProducts = products.filter((item) => wishlistIds.includes(item.id));

  const totalLikedValue = likedProducts.reduce((sum, item) => {
    const pct = getDiscountPercent(item);
    const unitPrice =
      pct > 0 ? Math.round((item.price * (100 - pct)) / 100) : item.price;
    return sum + unitPrice;
  }, 0);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Nút tròn biểu tượng trái tim cố định cạnh thanh kéo trình duyệt */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label={`Sản phẩm yêu thích (${likedProducts.length})`}
        title={`Sản phẩm yêu thích (${likedProducts.length})`}
        className={`wishlist-fab ${isOpen ? 'wishlist-fab--active' : ''}`}
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="currentColor"
          stroke="#0f172a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <span className="wishlist-fab__badge">{likedProducts.length}</span>
      </button>

      {/* Ngăn kéo hiển thị các sản phẩm đã thích */}
      {isOpen && (
        <div
          className="wishlist-backdrop"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Danh sách sản phẩm yêu thích"
        >
          <aside
            className="wishlist-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="wishlist-drawer__header">
              <div>
                <h2 className="wishlist-drawer__title">
                  Sản Phẩm Yêu Thích ({likedProducts.length})
                </h2>
                <p className="wishlist-drawer__subtitle">
                  Tổng tạm tính:{' '}
                  <strong>{formatPriceVnd(totalLikedValue)}</strong>
                </p>
              </div>

              <div className="wishlist-drawer__header-actions">
                {likedProducts.length > 0 && onClearWishlist && (
                  <button
                    type="button"
                    onClick={onClearWishlist}
                    className="wishlist-drawer__clear-btn"
                  >
                    Xóa hết
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng danh sách yêu thích"
                  className="wishlist-drawer__close-btn"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="wishlist-drawer__body">
              {likedProducts.length === 0 ? (
                <div className="wishlist-drawer__empty">
                  <p className="wishlist-drawer__empty-title">
                    Chưa có sản phẩm yêu thích nào
                  </p>
                  <p className="wishlist-drawer__empty-desc">
                    Bấm biểu tượng trái tim trên bất kỳ thẻ đồ chơi nào để lưu
                    lại và xem nhanh tại đây.
                  </p>
                </div>
              ) : (
                <div className="wishlist-drawer__grid">
                  {likedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      isWishlisted={true}
                      onToggleWishlist={onToggleWishlist}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
// #endregion