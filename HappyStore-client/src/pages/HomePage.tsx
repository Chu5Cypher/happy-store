// src/pages/HomePage.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { StorefrontSections } from '../components/ProductCard';
import { useStore } from '../components/Layout';
import { getErrorMessage } from '../services/api';
import { getBanners, type BannerSlide } from '../services/bannerService';

const TRUST_ITEMS = [
  {
    title: 'Chính hãng 100%',
    desc: 'Nguồn gốc rõ ràng, tem đầy đủ',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    title: 'Giao nhanh 2 giờ',
    desc: 'Nội thành đóng gói cẩn thận',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="1" y="3" width="15" height="13" rx="2" />
        <path d="M16 8h4l3 3v5h-7V8z" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
  },
  {
    title: 'Đổi trả 7 ngày',
    desc: 'Miễn phí khi có lỗi sản xuất',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
      </svg>
    ),
  },
  {
    title: 'An toàn cho bé',
    desc: 'Nhựa ABS không độc hại',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [homeContentError, setHomeContentError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const {
    products,
    brands,
    brandError,
    retryBrands,
    isLoading,
    productError,
    refreshProducts,
    filters,
    setFilters,
    wishlistIds,
    handleToggleWishlist,
    handleAddToCart,
    handleSelectProduct,
  } = useStore();

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getBanners(controller.signal)
      .then((bannerRows) => {
        if (active) {
          setBanners(bannerRows);
          setHomeContentError('');
        }
      })
      .catch((error: unknown) => {
        if (active) setHomeContentError(getErrorMessage(error));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  const handleSelectBrandFromHome = (brandName: string) => {
    setFilters({
      ...filters,
      keyword: brandName,
    });
    navigate('/products');
  };

  return (
    <>
      {(homeContentError || brandError) && (
        <div role="alert" className="home-content-error">
          <p>
            Không tải được dữ liệu trang chủ:{' '}
            {[homeContentError, brandError].filter(Boolean).join('; ')}
          </p>
          <button
            type="button"
            onClick={() => {
              retryBrands();
              setReloadKey((key) => key + 1);
            }}
          >
            Thử tải lại
          </button>
        </div>
      )}
      <Banner slides={banners} />

      <section className="trust-strip" aria-label="Cam kết của HappyStore">
        {TRUST_ITEMS.map((item) => (
          <div key={item.title} className="trust-strip__item">
            <span className="trust-strip__icon">{item.icon}</span>
            <div>
              <div className="trust-strip__title">{item.title}</div>
              <div className="trust-strip__desc">{item.desc}</div>
            </div>
          </div>
        ))}
      </section>

      {productError ? (
        <div role="alert" className="home-content-error">
          <p>{productError}</p>
          <button type="button" onClick={() => void refreshProducts()}>
            Thử tải lại
          </button>
        </div>
      ) : isLoading ? (
        <div className="skeleton-grid" aria-busy="true" aria-label="Đang tải sản phẩm">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-block skeleton-card__media" />
              <div className="skeleton-block skeleton-card__line skeleton-card__line--short" />
              <div className="skeleton-block skeleton-card__line" />
              <div className="skeleton-block skeleton-card__btn" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <p role="status">Chưa có sản phẩm nào được đăng bán.</p>
      ) : (
        <StorefrontSections
          products={products}
          brands={brands}
          wishlistIds={wishlistIds}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onSelectBrand={handleSelectBrandFromHome}
          onSelectProduct={handleSelectProduct}
        />
      )}
    </>
  );
}
