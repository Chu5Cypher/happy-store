// #region Imports & Types
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import './ProductCard.css';

export type AgeGroupKey = '1-3' | '3-6' | '6-12' | '12+';

export interface ProductItem {
  id: number | string;
  code: string;
  name: string;
  brand?: string;
  categoryCode?: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  promoTag?: string;
  isNew?: boolean;
  isHot?: boolean;
  ageGroup?: AgeGroupKey;
  minAge?: number;
  maxAge?: number;
  stock: number;
  images?: string[];
  description?: string;
}

export interface BrandLogoItem {
  id: string;
  name: string;
  logoUrl?: string;
  badgeText?: string;
}

export type AddToCartHandler = (
  product: ProductItem,
  event?: MouseEvent<HTMLButtonElement>
) => void;

interface ProductCardProps {
  product: ProductItem;
  isWishlisted?: boolean;
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectProduct?: (product: ProductItem) => void;
}
// #endregion

// #region Constants & Helpers
const ANGLE_LABELS = ['Chính diện', 'Góc nghiêng', 'Chi tiết', 'Mở hộp'];

const AGE_BUBBLES: { key: AgeGroupKey; label: string; sub: string }[] = [
  { key: '1-3', label: '1 - 3', sub: 'Tuổi chập chững' },
  { key: '3-6', label: '3 - 6', sub: 'Mầm non sáng tạo' },
  { key: '6-12', label: '6 - 12', sub: 'Tiểu học khám phá' },
  { key: '12+', label: '12+', sub: 'Sưu tầm & nâng cao' },
];

export const FEATURED_BRANDS_8: BrandLogoItem[] = [
  { id: 'b1', name: 'BoldBrick', badgeText: 'BB' },
  { id: 'b2', name: 'SpeedCraft', badgeText: 'SC' },
  { id: 'b3', name: 'SmartMind', badgeText: 'SM' },
  { id: 'b4', name: 'TinyJoy', badgeText: 'TJ' },
  { id: 'b5', name: 'RoboLab', badgeText: 'RL' },
  { id: 'b6', name: 'ArtPlay', badgeText: 'AP' },
  { id: 'b7', name: 'MiniTrack', badgeText: 'MT' },
  { id: 'b8', name: 'WonderCube', badgeText: 'WC' },
];

function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function getDiscountPercent(product: ProductItem): number {
  if (typeof product.discountPercent === 'number') {
    return Math.round(product.discountPercent);
  }
  if (product.originalPrice && product.originalPrice > product.price) {
    return Math.round(
      ((product.originalPrice - product.price) / product.originalPrice) * 100
    );
  }
  return 0;
}

function resolveAgeGroup(product: ProductItem): AgeGroupKey {
  if (product.ageGroup) return product.ageGroup;
  const age = product.minAge ?? 1;
  if (age <= 3) return '1-3';
  if (age <= 6) return '3-6';
  if (age <= 12) return '6-12';
  return '12+';
}
// #endregion

// #region ProductCard Component
export function ProductCard({
  product,
  isWishlisted = false,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}: ProductCardProps) {
  const gallery = (product.images ?? []).filter(Boolean);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setActiveImgIndex(0);
    setImgError(false);
  }, [product.id, gallery.length]);

  const currentImage = gallery[activeImgIndex];
  const computedDiscount = getDiscountPercent(product);
  const isOutOfStock = product.stock <= 0;

  const handleOpenDetail = () => {
    onSelectProduct?.(product);
  };

  return (
    <article className="product-card" aria-label={product.name}>
      <div>
        <div
          role="button"
          tabIndex={0}
          onClick={handleOpenDetail}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpenDetail();
            }
          }}
          className="product-card__media"
          style={{ cursor: onSelectProduct ? 'pointer' : 'default' }}
          title={onSelectProduct ? `Xem chi tiết ${product.name}` : undefined}
        >
          {product.isHot ? (
            <span className="product-card__badge product-card__badge--hot">
              HOT
            </span>
          ) : (
            product.isNew && (
              <span className="product-card__badge product-card__badge--new">
                NEW
              </span>
            )
          )}

          {computedDiscount > 0 && (
            <span className="product-card__badge product-card__badge--sale">
              -{computedDiscount}%
            </span>
          )}

          {currentImage && !imgError ? (
            <img
              src={currentImage}
              alt={`${product.name} - góc ${activeImgIndex + 1}`}
              className="product-card__img"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="product-card__placeholder">
              <span>{product.code}</span>
              <small>Chưa có ảnh góc {activeImgIndex + 1}</small>
            </div>
          )}
        </div>

        {product.promoTag && (
          <div className="product-card__promo-strip">{product.promoTag}</div>
        )}

        {gallery.length > 1 && (
          <div
            className="product-card__thumbs"
            aria-label={`Chọn góc ảnh cho ${product.code}`}
          >
            {gallery.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImgIndex(idx);
                  setImgError(false);
                }}
                className={`product-card__thumb-btn ${
                  idx === activeImgIndex ? 'product-card__thumb-btn--active' : ''
                }`}
              >
                {ANGLE_LABELS[idx] ?? `Góc ${idx + 1}`}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="product-card__body">
        <div className="product-card__meta">
          <span>{product.brand ?? 'HAPPYSTORE'}</span>
          <span className="product-card__code">Mã: {product.code}</span>
        </div>

        <h3
          className="product-card__title"
          title={product.name}
          onClick={handleOpenDetail}
          style={{ cursor: onSelectProduct ? 'pointer' : 'default' }}
        >
          {product.name}
        </h3>

        <div
          className={`product-card__stock ${
            isOutOfStock ? 'product-card__stock--out' : ''
          }`}
        >
          {isOutOfStock ? 'Hết hàng' : `Còn ${product.stock} sản phẩm`}
        </div>

        <div className="product-card__price-row">
          <span className="product-card__price">{formatVnd(product.price)}</span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="product-card__old-price">
              {formatVnd(product.originalPrice)}
            </span>
          )}
        </div>
      </div>

      <div className="product-card__actions">
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart?.(product, e);
          }}
          className="product-card__add-btn"
        >
          {isOutOfStock ? 'Tạm hết hàng' : 'Thêm Vào Giỏ Hàng'}
        </button>

        <button
          type="button"
          aria-label="Yêu thích sản phẩm"
          aria-pressed={isWishlisted}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist?.(product);
          }}
          className={`product-card__wish-btn ${
            isWishlisted ? 'product-card__wish-btn--active' : ''
          }`}
        >
          {isWishlisted ? '♥' : '♡'}
        </button>
      </div>
    </article>
  );
}
// #endregion

// #region Scrollable 4-Card Shelf (Phần 1 & Phần 2)
interface ScrollableProductShelfProps {
  title: string;
  pillText?: string;
  pillVariant?: 'yellow' | 'indigo';
  products: ProductItem[];
  wishlistIds?: (number | string)[];
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectProduct?: (product: ProductItem) => void;
}

function ScrollableProductShelf({
  title,
  pillText,
  pillVariant = 'yellow',
  products,
  wishlistIds = [],
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}: ScrollableProductShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [sliderValue, setSliderValue] = useState(0);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setSliderValue(0);
      return;
    }
    setSliderValue(Math.round((el.scrollLeft / maxScroll) * 100));
  };

  const handleSliderChange = (nextVal: number) => {
    setSliderValue(nextVal);
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    el.scrollTo({
      left: (nextVal / 100) * maxScroll,
      behavior: 'smooth',
    });
  };

  const handleStep = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * el.clientWidth,
      behavior: 'smooth',
    });
  };

  if (products.length === 0) return null;

  return (
    <section className="store-section" aria-label={title}>
      <div className="store-section__header">
        <div className="store-section__title-wrap">
          <h2 className="store-section__title">{title}</h2>
          {pillText && (
            <span
              className={`store-section__pill ${
                pillVariant === 'indigo' ? 'store-section__pill--indigo' : ''
              }`}
            >
              {pillText}
            </span>
          )}
        </div>

        <div className="shelf-controls">
          <button
            type="button"
            className="shelf-nav-btn"
            onClick={() => handleStep(-1)}
          >
            ← 4 sản phẩm trước
          </button>
          <button
            type="button"
            className="shelf-nav-btn"
            onClick={() => handleStep(1)}
          >
            4 sản phẩm tiếp →
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className="shelf-track"
        onScroll={handleTrackScroll}
      >
        {products.map((item) => (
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

      <div className="shelf-footer-bar">
        <input
          type="range"
          min={0}
          max={100}
          value={sliderValue}
          aria-label={`Thanh kéo xem sản phẩm ${title}`}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          className="shelf-range"
        />
      </div>
    </section>
  );
}
// #endregion

// #region Storefront Showcase Sections (Phần 1 -> Phần 5)
interface StorefrontSectionsProps {
  products: ProductItem[];
  brands?: BrandLogoItem[];
  wishlistIds?: (number | string)[];
  onToggleWishlist?: (product: ProductItem) => void;
  onAddToCart?: AddToCartHandler;
  onSelectBrand?: (brandName: string) => void;
  onSelectProduct?: (product: ProductItem) => void;
}

export function StorefrontSections({
  products,
  brands = FEATURED_BRANDS_8,
  wishlistIds = [],
  onToggleWishlist,
  onAddToCart,
  onSelectBrand,
  onSelectProduct,
}: StorefrontSectionsProps) {
  const [selectedAge, setSelectedAge] = useState<AgeGroupKey>('1-3');

  const hotProducts = useMemo(() => {
    const flagged = products.filter((p) => p.isHot);
    return flagged.length > 0 ? flagged : products.slice(0, 8);
  }, [products]);

  const fixed20DiscountProducts = useMemo(
    () => products.filter((p) => getDiscountPercent(p) === 20).slice(0, 4),
    [products]
  );

  const ageFilteredProducts = useMemo(
    () =>
      products
        .filter((p) => resolveAgeGroup(p) === selectedAge)
        .slice(0, 4),
    [products, selectedAge]
  );

  const eightBrands = useMemo(() => brands.slice(0, 8), [brands]);

  return (
    <>
      <ScrollableProductShelf
        title="Sản Phẩm Nổi Bật"
        pillText="Kéo để xem 4 sản phẩm tiếp theo"
        products={products}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={onAddToCart}
        onSelectProduct={onSelectProduct}
      />

      <ScrollableProductShelf
        title="Sản Phẩm Hot"
        pillText="Bán chạy • Kéo xem tiếp"
        pillVariant="indigo"
        products={hotProducts}
        wishlistIds={wishlistIds}
        onToggleWishlist={onToggleWishlist}
        onAddToCart={onAddToCart}
        onSelectProduct={onSelectProduct}
      />

      <section className="store-section" aria-label="Sản phẩm giảm giá 20%">
        <div className="store-section__header">
          <div className="store-section__title-wrap">
            <h2 className="store-section__title">Ưu Đãi Cố Định 20%</h2>
            <span className="store-section__pill">-20% • Tối đa 4 sản phẩm</span>
          </div>
        </div>

        {fixed20DiscountProducts.length === 0 ? (
          <p style={{ fontSize: 14, color: '#475569' }}>
            Hiện chưa có sản phẩm nào đang giảm đúng 20%.
          </p>
        ) : (
          <div className="product-grid product-grid--fixed-4">
            {fixed20DiscountProducts.map((item) => (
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

      <section className="store-section" aria-label="Chọn đồ chơi theo độ tuổi">
        <div className="store-section__header">
          <div className="store-section__title-wrap">
            <h2 className="store-section__title">Chọn Theo Độ Tuổi</h2>
            <span className="store-section__pill store-section__pill--indigo">
              Đang xem: {selectedAge} tuổi (4 sản phẩm)
            </span>
          </div>
        </div>

        <div className="age-bubbles" role="tablist" aria-label="Nhóm độ tuổi">
          {AGE_BUBBLES.map((bubble) => {
            const active = selectedAge === bubble.key;
            return (
              <button
                key={bubble.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedAge(bubble.key)}
                className={`age-bubble ${active ? 'age-bubble--active' : ''}`}
              >
                <span className="age-bubble__range">{bubble.label}</span>
                <span className="age-bubble__sub">{bubble.sub}</span>
              </button>
            );
          })}
        </div>

        {ageFilteredProducts.length === 0 ? (
          <p style={{ fontSize: 14, color: '#475569' }}>
            Chưa có sản phẩm cho nhóm độ tuổi {selectedAge}.
          </p>
        ) : (
          <div className="product-grid product-grid--fixed-4">
            {ageFilteredProducts.map((item) => (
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

      <section className="store-section" aria-label="Thương hiệu nổi bật">
        <div className="store-section__header">
          <div className="store-section__title-wrap">
            <h2 className="store-section__title">Thương Hiệu Nổi Bật</h2>
            <span className="store-section__pill">8 thương hiệu chính hãng</span>
          </div>
        </div>

        <div className="brand-grid-8">
          {eightBrands.map((brand) => (
            <button
              key={brand.id}
              type="button"
              className="brand-card"
              onClick={() => onSelectBrand?.(brand.name)}
            >
              {brand.logoUrl ? (
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="brand-card__logo"
                />
              ) : (
                <span className="brand-card__monogram">
                  {brand.badgeText ?? brand.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="brand-card__name">{brand.name}</span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
// #endregion