// #region Imports & Types
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getDiscountPercent,
  ProductCard,
  type AddToCartHandler,
  type ProductItem,
} from '../components/ProductCard';
import { useStore } from '../components/Layout';
import './PromotionsPage.css';

type PromoFilterKey = 'all' | 'exact-20' | 'over-20' | 'tagged';

interface PromotionsPageProps {
  products?: ProductItem[];
  wishlistIds?: (number | string)[];
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectProduct?: (product: ProductItem) => void;
  onGoProducts?: () => void;
}

const PROMO_TABS: { key: PromoFilterKey; label: string }[] = [
  { key: 'all', label: 'Tất cả ưu đãi' },
  { key: 'exact-20', label: 'Giảm cố định 20%' },
  { key: 'over-20', label: 'Giảm trên 20%' },
  { key: 'tagged', label: 'Có quà / Tag ưu đãi' },
];
// #endregion

// #region PromotionsPage Component
export function PromotionsPage({
  products: propProducts,
  wishlistIds: propWishlistIds,
  onToggleWishlist: propOnToggleWishlist,
  onAddToCart: propOnAddToCart,
  onSelectProduct: propOnSelectProduct,
  onGoProducts: propOnGoProducts,
}: PromotionsPageProps) {
  const navigate = useNavigate();
  const store = useStore();

  const products = propProducts ?? store.products;
  const wishlistIds = propWishlistIds ?? store.wishlistIds;
  const onToggleWishlist = propOnToggleWishlist ?? store.handleToggleWishlist;
  const onAddToCart = propOnAddToCart ?? store.handleAddToCart;
  const onSelectProduct = propOnSelectProduct ?? store.handleSelectProduct;
  const handleGoProducts = propOnGoProducts ?? (() => navigate('/products'));

  const [activeTab, setActiveTab] = useState<PromoFilterKey>('all');

  const promoProducts = useMemo(() => {
    return products.filter((item) => {
      const pct = getDiscountPercent(item);
      const hasOriginalDrop =
        typeof item.originalPrice === 'number' &&
        item.originalPrice > item.price;
      return pct > 0 || hasOriginalDrop || Boolean(item.promoTag);
    });
  }, [products]);

  const maxDiscount = useMemo(() => {
    if (promoProducts.length === 0) return 0;
    return Math.max(...promoProducts.map((p) => getDiscountPercent(p)));
  }, [promoProducts]);

  const visibleProducts = useMemo(() => {
    return promoProducts.filter((item) => {
      const pct = getDiscountPercent(item);
      if (activeTab === 'exact-20') return pct === 20;
      if (activeTab === 'over-20') return pct > 20;
      if (activeTab === 'tagged') return Boolean(item.promoTag);
      return true;
    });
  }, [promoProducts, activeTab]);

  return (
    <div className="promo-page">
      {/* Hero Khuyến Mãi */}
      <section className="promo-hero" aria-label="Chương trình khuyến mãi">
        <div className="promo-hero__content">
          <span className="promo-hero__badge">KHUYẾN MÃI HAPPYSTORE</span>
          <h1 className="promo-hero__title">
            Săn <span>Ưu Đãi Đồ Chơi</span> &amp; Quà Tặng Hấp Dẫn
          </h1>
          <p className="promo-hero__desc">
            Tổng hợp các sản phẩm giảm giá trực tiếp, mức giảm cố định 20% và
            các mẫu đồ chơi đi kèm thẻ ưu đãi đặc biệt.
          </p>
        </div>

        <div className="promo-hero__stats">
          <div className="promo-stat-pill">
            <div className="promo-stat-pill__num">{promoProducts.length}</div>
            <div className="promo-stat-pill__label">Sản phẩm ưu đãi</div>
          </div>
          <div className="promo-stat-pill">
            <div className="promo-stat-pill__num">-{maxDiscount}%</div>
            <div className="promo-stat-pill__label">Mức giảm cao nhất</div>
          </div>
        </div>
      </section>

      {/* Bộ lọc nhanh mức ưu đãi */}
      <div className="promo-tabs" role="tablist" aria-label="Lọc ưu đãi">
        {PROMO_TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.key)}
              className={`promo-tab-btn ${
                active ? 'promo-tab-btn--active' : ''
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Danh sách sản phẩm khuyến mãi */}
      {visibleProducts.length === 0 ? (
        <div className="cart-empty">
          <h2 className="cart-empty__title">
            Chưa có sản phẩm cho nhóm ưu đãi này
          </h2>
          <p className="cart-empty__desc">
            Thử chọn tab ưu đãi khác hoặc xem toàn bộ danh sách đồ chơi tại cửa
            hàng.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className="about-btn about-btn--secondary"
            >
              Xem tất cả ưu đãi
            </button>
            <button
              type="button"
              onClick={handleGoProducts}
              className="about-btn about-btn--primary"
            >
              Tất cả sản phẩm
            </button>
          </div>
        </div>
      ) : (
        <section className="promo-grid" aria-label="Danh sách sản phẩm khuyến mãi">
          {visibleProducts.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              isWishlisted={wishlistIds.includes(item.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </section>
      )}
    </div>
  );
}
// #endregion