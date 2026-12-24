// #region Imports & Types
import { useMemo, useRef, useState } from 'react';
import {
  ProductCard,
  type AddToCartHandler,
  type AgeGroupKey,
  type ProductItem,
} from '../components/ProductCard';
import type { CategoryOption, SearchFilterState } from '../components/SearchBar';
import { useStore } from '../components/Layout';
import './ProductsPage.css';

type SidebarPriceKey =
  | 'all'
  | 'under-150k'
  | '150k-300k'
  | '300k-500k'
  | 'over-500k';

interface ProductsPageProps {
  allProducts?: ProductItem[];
  filteredProducts?: ProductItem[];
  filters?: SearchFilterState;
  categories?: CategoryOption[];
  wishlistIds?: (number | string)[];
  onChangeCategory?: (categoryCode: string) => void;
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectProduct?: (product: ProductItem) => void;
  onResetAll?: () => void;
}

const PRICE_OPTIONS: { key: SidebarPriceKey; label: string }[] = [
  { key: 'all', label: 'Tất cả mức giá' },
  { key: 'under-150k', label: 'Dưới 150.000đ' },
  { key: '150k-300k', label: '150.000đ – 300.000đ' },
  { key: '300k-500k', label: '300.000đ – 500.000đ' },
  { key: 'over-500k', label: 'Trên 500.000đ' },
];

const AGE_OPTIONS: { key: AgeGroupKey; label: string }[] = [
  { key: '1-3', label: '1 - 3 tuổi' },
  { key: '3-6', label: '3 - 6 tuổi' },
  { key: '6-12', label: '6 - 12 tuổi' },
  { key: '12+', label: '12+ tuổi' },
];

function matchPriceBucket(price: number, bucket: SidebarPriceKey): boolean {
  switch (bucket) {
    case 'under-150k':
      return price < 150000;
    case '150k-300k':
      return price >= 150000 && price <= 300000;
    case '300k-500k':
      return price > 300000 && price <= 500000;
    case 'over-500k':
      return price > 500000;
    default:
      return true;
  }
}

function resolveProductAgeGroup(product: ProductItem): AgeGroupKey {
  if (product.ageGroup) return product.ageGroup;
  const age = product.minAge ?? 1;
  if (age <= 3) return '1-3';
  if (age <= 6) return '3-6';
  if (age <= 12) return '6-12';
  return '12+';
}
// #endregion

// #region ProductsPage Component
export function ProductsPage({
  allProducts: propAllProducts,
  filteredProducts: propFilteredProducts,
  filters: propFilters,
  categories: propCategories,
  wishlistIds: propWishlistIds,
  onChangeCategory: propOnChangeCategory,
  onToggleWishlist: propOnToggleWishlist,
  onAddToCart: propOnAddToCart,
  onSelectProduct: propOnSelectProduct,
  onResetAll: propOnResetAll,
}: ProductsPageProps) {
  const store = useStore();

  const allProducts = propAllProducts ?? store.products;
  const categories = propCategories ?? store.categories;
  const brands = store.brands;
  const {
    isLoading,
    productError,
    refreshProducts,
    categoryError,
    retryCategories,
  } = store;
  const filters = propFilters ?? store.filters;
  const wishlistIds = propWishlistIds ?? store.wishlistIds;
  const onToggleWishlist = propOnToggleWishlist ?? store.handleToggleWishlist;
  const onAddToCart = propOnAddToCart ?? store.handleAddToCart;
  const onSelectProduct = propOnSelectProduct ?? store.handleSelectProduct;

  const handleChangeCategory = (categoryCode: string) => {
    if (propOnChangeCategory) {
      propOnChangeCategory(categoryCode);
      return;
    }
    store.setFilters({ ...store.filters, categoryCode });
  };

  const handleResetAll = () => {
    if (propOnResetAll) {
      propOnResetAll();
      return;
    }
    store.resetFilters();
  };

  const computedFilteredProducts = useMemo(() => {
    const q = filters.keyword.trim().toLowerCase();
    return allProducts.filter((item) => {
      if (q) {
        const matchName = item.name.toLowerCase().includes(q);
        const matchCode = item.code.toLowerCase().includes(q);
        const matchBrand = (item.brand ?? '').toLowerCase().includes(q);
        if (!matchName && !matchCode && !matchBrand) return false;
      }

      if (
        filters.categoryCode &&
        item.categoryCode?.toUpperCase() !== filters.categoryCode.toUpperCase()
      ) {
        return false;
      }

      if (filters.onlyInStock && item.stock <= 0) {
        return false;
      }

      if (filters.priceRange === 'under-150k' && item.price >= 150000) {
        return false;
      }
      if (
        filters.priceRange === '150k-300k' &&
        (item.price < 150000 || item.price > 300000)
      ) {
        return false;
      }
      if (filters.priceRange === 'over-300k' && item.price <= 300000) {
        return false;
      }

      return true;
    });
  }, [allProducts, filters]);

  const filteredProducts = propFilteredProducts ?? computedFilteredProducts;

  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedPrice, setSelectedPrice] = useState<SidebarPriceKey>('all');
  const [selectedAge, setSelectedAge] = useState<AgeGroupKey | ''>('');

  const carouselRef = useRef<HTMLDivElement>(null);
  const [carouselProgress, setCarouselProgress] = useState(0);

  const visibleProducts = useMemo(() => {
    return filteredProducts.filter((item) => {
      if (
        selectedBrand &&
        (item.brand ?? '').toLowerCase() !== selectedBrand.toLowerCase()
      ) {
        return false;
      }

      if (selectedPrice !== 'all' && !matchPriceBucket(item.price, selectedPrice)) {
        return false;
      }

      if (selectedAge && resolveProductAgeGroup(item) !== selectedAge) {
        return false;
      }

      return true;
    });
  }, [filteredProducts, selectedBrand, selectedPrice, selectedAge]);

  const carouselProducts = useMemo(() => {
    const highlighted = allProducts.filter((p) => p.isHot || p.isNew);
    return highlighted.length > 0 ? highlighted : allProducts;
  }, [allProducts]);

  const handleCarouselScroll = () => {
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCarouselProgress(
      maxScroll <= 0 ? 0 : Math.round((el.scrollLeft / maxScroll) * 100)
    );
  };

  const handleCarouselRange = (val: number) => {
    setCarouselProgress(val);
    const el = carouselRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: (val / 100) * maxScroll, behavior: 'smooth' });
  };

  const handleCarouselStep = (dir: -1 | 1) => {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  const handleResetSidebarAndSearch = () => {
    setSelectedBrand('');
    setSelectedPrice('all');
    setSelectedAge('');
    handleResetAll();
  };

  const hasAnyFilter =
    Boolean(filters.categoryCode) ||
    Boolean(selectedBrand) ||
    selectedPrice !== 'all' ||
    Boolean(selectedAge) ||
    Boolean(filters.keyword) ||
    filters.priceRange !== 'all' ||
    filters.onlyInStock;

  return (
    <div className="products-page">
      <div className="products-page__main">
        {/* #region Left Sidebar Filter (Static - không chạy theo khi cuộn) */}
        <aside
          className="products-sidebar"
          aria-label="Bộ lọc danh mục, mức giá, độ tuổi và thương hiệu"
        >
          {/* 1. Loại đồ chơi */}
          <div className="products-sidebar__group">
            <h2 className="products-sidebar__title">Loại Đồ Chơi</h2>
            <button
              type="button"
              onClick={() => handleChangeCategory('')}
              className={`products-sidebar__btn ${
                filters.categoryCode === '' ? 'products-sidebar__btn--active' : ''
              }`}
            >
              <span>Tất cả sản phẩm</span>
              <span className="products-sidebar__count">{allProducts.length}</span>
            </button>

            {categories.map((cat) => {
              const count = allProducts.filter(
                (p) => p.categoryCode?.toUpperCase() === cat.code.toUpperCase()
              ).length;
              const active =
                filters.categoryCode.toUpperCase() === cat.code.toUpperCase();

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleChangeCategory(cat.code)}
                  className={`products-sidebar__btn ${
                    active ? 'products-sidebar__btn--active' : ''
                  }`}
                >
                  <span>
                    {cat.code} - {cat.name}
                  </span>
                  <span className="products-sidebar__count">{count}</span>
                </button>
              );
            })}
          </div>

          {/* 2. Mức giá */}
          <div className="products-sidebar__group">
            <h2 className="products-sidebar__title">Mức Giá</h2>
            {PRICE_OPTIONS.map((opt) => {
              const count =
                opt.key === 'all'
                  ? allProducts.length
                  : allProducts.filter((p) => matchPriceBucket(p.price, opt.key))
                      .length;
              const active = selectedPrice === opt.key;

              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSelectedPrice(opt.key)}
                  className={`products-sidebar__btn ${
                    active ? 'products-sidebar__btn--active' : ''
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="products-sidebar__count">{count}</span>
                </button>
              );
            })}
          </div>

          {/* 3. Độ tuổi */}
          <div className="products-sidebar__group">
            <h2 className="products-sidebar__title">Độ Tuổi</h2>
            <div className="products-sidebar__age-grid">
              {AGE_OPTIONS.map((age) => {
                const count = allProducts.filter(
                  (p) => resolveProductAgeGroup(p) === age.key
                ).length;
                const active = selectedAge === age.key;

                return (
                  <button
                    key={age.key}
                    type="button"
                    onClick={() => setSelectedAge(active ? '' : age.key)}
                    className={`products-sidebar__age-pill ${
                      active ? 'products-sidebar__age-pill--active' : ''
                    }`}
                  >
                    <span>{age.label}</span>
                    <small>{count} SP</small>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Thương hiệu hợp tác */}
          <div className="products-sidebar__group">
            <h2 className="products-sidebar__title">Thương Hiệu Hợp Tác</h2>
            <button
              type="button"
              onClick={() => setSelectedBrand('')}
              className={`products-sidebar__btn ${
                selectedBrand === '' ? 'products-sidebar__btn--active' : ''
              }`}
            >
              <span>Tất cả thương hiệu</span>
              <span className="products-sidebar__count">
                {brands.length}
              </span>
            </button>

            {brands.map((brand) => {
              const count = allProducts.filter(
                (p) =>
                  (p.brand ?? '').toLowerCase() === brand.name.toLowerCase()
              ).length;
              const active =
                selectedBrand.toLowerCase() === brand.name.toLowerCase();

              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setSelectedBrand(active ? '' : brand.name)}
                  className={`products-sidebar__btn ${
                    active ? 'products-sidebar__btn--active' : ''
                  }`}
                >
                  <span>{brand.name}</span>
                  <span className="products-sidebar__count">{count}</span>
                </button>
              );
            })}
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={handleResetSidebarAndSearch}
              className="search-bar__reset-btn"
              style={{ width: '100%' }}
            >
              Xóa tất cả bộ lọc
            </button>
          )}
        </aside>
        {/* #endregion */}

        {/* #region Right Full Product Grid */}
        <section aria-label="Danh sách toàn bộ sản phẩm">
          <div className="products-catalog__topbar">
            <h1 className="products-catalog__title">
              {selectedBrand
                ? `Đồ chơi thương hiệu ${selectedBrand}`
                : selectedAge
                ? `Đồ chơi cho độ tuổi ${selectedAge}`
                : filters.categoryCode
                ? `Danh mục ${filters.categoryCode}`
                : 'Tất Cả Sản Phẩm HappyStore'}
            </h1>
            <span className="products-catalog__meta">
              Hiển thị {visibleProducts.length} / {allProducts.length} sản phẩm
            </span>
          </div>

          {categoryError && (
            <div role="alert">
              <p>Không tải được danh mục: {categoryError}</p>
              <button type="button" onClick={retryCategories}>
                Tải lại danh mục
              </button>
            </div>
          )}

          {productError ? (
            <div role="alert">
              <p>{productError}</p>
              <button type="button" onClick={() => void refreshProducts()}>
                Thử tải lại
              </button>
            </div>
          ) : isLoading && allProducts.length === 0 ? (
            <p role="status">Đang tải sản phẩm...</p>
          ) : visibleProducts.length === 0 ? (
            <div className="cart-empty">
              <h2 className="cart-empty__title">
                Không có sản phẩm khớp lựa chọn hiện tại
              </h2>
              <p className="cart-empty__desc">
                Thử chọn loại đồ chơi, mức giá, độ tuổi hoặc thương hiệu khác.
              </p>
              <button
                type="button"
                onClick={handleResetSidebarAndSearch}
                className="about-btn about-btn--primary"
              >
                Xem toàn bộ sản phẩm
              </button>
            </div>
          ) : (
            <div className="products-catalog__grid">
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
            </div>
          )}
        </section>
        {/* #endregion */}
      </div>

      {/* #region Bottom Carousel */}
      <section
        className="products-bottom-carousel"
        aria-label="Gợi ý nổi bật dạng băng chuyền"
      >
        <div className="store-section__header">
          <div className="store-section__title-wrap">
            <h2 className="store-section__title">Có Thể Bé Sẽ Thích</h2>
            <span className="store-section__pill store-section__pill--indigo">
              Lướt xem nhanh 4 sản phẩm/lượt
            </span>
          </div>

          <div className="shelf-controls">
            <button
              type="button"
              className="shelf-nav-btn"
              onClick={() => handleCarouselStep(-1)}
            >
              ← Trước
            </button>
            <button
              type="button"
              className="shelf-nav-btn"
              onClick={() => handleCarouselStep(1)}
            >
              Tiếp →
            </button>
          </div>
        </div>

        <div
          ref={carouselRef}
          className="shelf-track"
          onScroll={handleCarouselScroll}
        >
          {carouselProducts.map((item) => (
            <ProductCard
              key={`carousel-${item.id}`}
              product={item}
              isWishlisted={wishlistIds.includes(item.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={onAddToCart}
              onSelectProduct={onSelectProduct}
            />
          ))}
        </div>

        <div className="shelf-footer-bar">
          <input
            type="range"
            min={0}
            max={100}
            value={carouselProgress}
            aria-label="Thanh kéo carousel gợi ý sản phẩm"
            onChange={(e) => handleCarouselRange(Number(e.target.value))}
            className="shelf-range"
          />
        </div>
      </section>
      {/* #endregion */}
    </div>
  );
}
// #endregion