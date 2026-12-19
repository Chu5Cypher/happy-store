// src/pages/HomePage.tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { StorefrontSections } from '../components/ProductCard';
import { useStore } from '../components/Layout';
import { getErrorMessage } from '../services/api';
import { getBanners, type BannerSlide } from '../services/bannerService';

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

  const getBannerProduct = (slide: BannerSlide) =>
    products.find((product) => Number(product.id) === slide.targetProductId);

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
      <Banner
        slides={banners}
        onPrimaryAction={(slide) => {
          if (slide.targetProductId !== null) {
            navigate(`/products/${slide.targetProductId}`);
          }
        }}
        onSecondaryAction={() => navigate('/new')}
        canAddToCart={(slide) => (getBannerProduct(slide)?.stock ?? 0) > 0}
        onAddToCart={(slide, event) => {
          const product = getBannerProduct(slide);
          if (product) handleAddToCart(product, event);
        }}
      />

      {productError ? (
        <div role="alert">
          <p>{productError}</p>
          <button type="button" onClick={() => void refreshProducts()}>
            Thử tải lại
          </button>
        </div>
      ) : isLoading ? (
        <p style={{ fontWeight: 700 }}>Đang tải danh sách đồ chơi...</p>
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