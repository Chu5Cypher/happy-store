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
    usingFallback,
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

      {usingFallback && (
        <p style={{ fontSize: 13, color: '#475569', marginBottom: 14 }}>
          Đang hiển thị dữ liệu mẫu cục bộ (chưa kết nối được API backend).
        </p>
      )}

      {isLoading ? (
        <p style={{ fontWeight: 700 }}>Đang tải danh sách đồ chơi...</p>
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