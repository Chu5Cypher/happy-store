// #region Imports & Types
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ProductCard,
  type AddToCartHandler,
  type ProductItem,
} from '../components/ProductCard';
import type { CategoryOption } from '../components/SearchBar';
import { useStore } from '../components/Layout';
import './NewArrivalsPage.css';

interface NewArrivalsPageProps {
  products?: ProductItem[];
  categories?: CategoryOption[];
  wishlistIds?: (number | string)[];
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectProduct?: (product: ProductItem) => void;
  onGoProducts?: () => void;
}

const DEFAULT_CATEGORIES: CategoryOption[] = [
  { id: 1, code: 'MH', name: 'Mô hình & Xe' },
  { id: 2, code: 'LG', name: 'Lắp ghép & Xếp hình' },
  { id: 3, code: 'TT', name: 'Đồ chơi trí tuệ' },
  { id: 4, code: 'BB', name: 'Đồ chơi cho bé' },
];
// #endregion

// #region NewArrivalsPage Component
export function NewArrivalsPage({
  products: propProducts,
  categories = DEFAULT_CATEGORIES,
  wishlistIds: propWishlistIds,
  onToggleWishlist: propOnToggleWishlist,
  onAddToCart: propOnAddToCart,
  onSelectProduct: propOnSelectProduct,
  onGoProducts: propOnGoProducts,
}: NewArrivalsPageProps) {
  const navigate = useNavigate();
  const store = useStore();

  const products = propProducts ?? store.products;
  const wishlistIds = propWishlistIds ?? store.wishlistIds;
  const onToggleWishlist = propOnToggleWishlist ?? store.handleToggleWishlist;
  const onAddToCart = propOnAddToCart ?? store.handleAddToCart;
  const onSelectProduct = propOnSelectProduct ?? store.handleSelectProduct;
  const handleGoProducts = propOnGoProducts ?? (() => navigate('/products'));

  const [selectedCode, setSelectedCode] = useState<string>('');

  const newProducts = useMemo(
    () => products.filter((item) => Boolean(item.isNew)),
    [products]
  );

  const visibleProducts = useMemo(() => {
    if (!selectedCode) return newProducts;
    return newProducts.filter(
      (item) => item.categoryCode?.toUpperCase() === selectedCode.toUpperCase()
    );
  }, [newProducts, selectedCode]);

  return (
    <div className="new-page">
      {/* Hero Hàng Mới */}
      <section className="new-hero" aria-label="Hàng mới cập bến">
        <div className="new-hero__content">
          <span className="new-hero__badge">NEW ARRIVALS • MỚI CẬP BẾN</span>
          <h1 className="new-hero__title">
            Khám Phá <span>Đồ Chơi Hàng Mới</span> Tại HappyStore
          </h1>
          <p className="new-hero__desc">
            Cập nhật các mẫu mô hình sưu tầm, bộ lắp ghép mới và đồ chơi sáng
            tạo vừa lên kệ cho bé và người sưu tầm.
          </p>
        </div>

        <div className="new-hero__count-card">
          <div className="new-hero__count-num">{newProducts.length}</div>
          <div className="new-hero__count-label">Mẫu hàng mới</div>
        </div>
      </section>

      {/* Lọc nhanh theo loại đồ chơi */}
      <div className="new-cat-bar" role="tablist" aria-label="Lọc hàng mới theo loại">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCode === ''}
          onClick={() => setSelectedCode('')}
          className={`new-cat-btn ${
            selectedCode === '' ? 'new-cat-btn--active' : ''
          }`}
        >
          Tất cả ({newProducts.length})
        </button>

        {categories.map((cat) => {
          const count = newProducts.filter(
            (p) => p.categoryCode?.toUpperCase() === cat.code.toUpperCase()
          ).length;
          const active = selectedCode.toUpperCase() === cat.code.toUpperCase();

          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCode(active ? '' : cat.code)}
              className={`new-cat-btn ${
                active ? 'new-cat-btn--active' : ''
              }`}
            >
              {cat.code} - {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Danh sách hàng mới */}
      {visibleProducts.length === 0 ? (
        <div className="cart-empty">
          <h2 className="cart-empty__title">
            Chưa có hàng mới trong danh mục này
          </h2>
          <p className="cart-empty__desc">
            Bạn có thể xem tất cả hàng mới hoặc khám phá toàn bộ sản phẩm hiện
            có.
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              type="button"
              onClick={() => setSelectedCode('')}
              className="about-btn about-btn--secondary"
            >
              Xem tất cả hàng mới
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
        <section className="new-grid" aria-label="Danh sách sản phẩm hàng mới">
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