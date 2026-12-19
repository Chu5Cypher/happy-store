// src/pages/HomePage.tsx
import { useNavigate } from 'react-router-dom';
import { Banner } from '../components/Banner';
import { StorefrontSections } from '../components/ProductCard';
import { useStore } from '../components/Layout';

export default function HomePage() {
  const navigate = useNavigate();
  const {
    products,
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

  const handleSelectBrandFromHome = (brandName: string) => {
    setFilters({
      ...filters,
      keyword: brandName,
    });
    navigate('/products');
  };

  return (
    <>
      <Banner
        onPrimaryAction={() => navigate('/products')}
        onSecondaryAction={() => navigate('/new')}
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