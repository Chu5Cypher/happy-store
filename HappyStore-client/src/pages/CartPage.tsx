// #region Imports & Types
import { useEffect, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProductCard, type ProductItem } from '../components/ProductCard';
import { useStore } from '../components/Layout';
import './CartPage.css';

export interface CartEntry {
  product: ProductItem;
  quantity: number;
}

interface CartPageProps {
  items?: CartEntry[];
  suggestedProducts?: ProductItem[];
  wishlistIds?: (number | string)[];
  onUpdateQuantity?: (productId: number | string, delta: number) => void;
  onRemoveItem?: (productId: number | string) => void;
  onClearCart?: () => void;
  onAddProduct?: (
    product: ProductItem,
    event?: MouseEvent<HTMLButtonElement>
  ) => void;
  onToggleWishlist?: (product: ProductItem) => void;
  onSelectProduct?: (product: ProductItem) => void;
  onContinueShopping?: () => void;
}

const ORDERS_STORAGE_KEY = 'happystore_orders_v1';

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}
// #endregion

// #region CartPage Component
export function CartPage({
  items: propItems,
  suggestedProducts: propSuggestedProducts,
  wishlistIds: propWishlistIds,
  onUpdateQuantity: propOnUpdateQuantity,
  onRemoveItem: propOnRemoveItem,
  onClearCart: propOnClearCart,
  onAddProduct: propOnAddProduct,
  onToggleWishlist: propOnToggleWishlist,
  onSelectProduct: propOnSelectProduct,
  onContinueShopping: propOnContinueShopping,
}: CartPageProps) {
  const navigate = useNavigate();
  const store = useStore();

  const items = propItems ?? store.cartItems;
  const suggestedProducts = propSuggestedProducts ?? store.products;
  const wishlistIds = propWishlistIds ?? store.wishlistIds;
  const onUpdateQuantity = propOnUpdateQuantity ?? store.handleUpdateQuantity;
  const onRemoveItem = propOnRemoveItem ?? store.handleRemoveCartItem;
  const onClearCart = propOnClearCart ?? store.handleClearCart;
  const onAddProduct = propOnAddProduct ?? store.handleAddToCart;
  const onToggleWishlist = propOnToggleWishlist ?? store.handleToggleWishlist;
  const onSelectProduct = propOnSelectProduct ?? store.handleSelectProduct;
  const onContinueShopping =
    propOnContinueShopping ?? (() => navigate('/products'));

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [orderSuccessCode, setOrderSuccessCode] = useState<string | null>(null);

  useEffect(() => {
    if (!store.currentUser) return;
    setCustomerName((prev) => prev || store.currentUser?.fullName || '');
    setCustomerPhone((prev) => prev || store.currentUser?.phone || '');
    setCustomerAddress((prev) => prev || store.currentUser?.address || '');
  }, [store.currentUser]);

  const totalQuantity = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = items.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 500000 ? 0 : 30000;
  const grandTotal = subtotal + shippingFee;

  const handleCheckout = () => {
    if (items.length === 0) return;

    const orderId = `DH${Date.now().toString().slice(-6)}`;
    const newOrder = {
      id: orderId,
      createdAt: new Date().toLocaleString('vi-VN'),
      customerName:
        customerName.trim() || store.currentUser?.fullName || 'Khách vãng lai',
      customerPhone:
        customerPhone.trim() || store.currentUser?.phone || 'Chưa cung cấp',
      customerAddress:
        customerAddress.trim() || store.currentUser?.address || 'Chưa cung cấp',
      items: items.map((entry) => ({
        code: entry.product.code,
        name: entry.product.name,
        price: entry.product.price,
        quantity: entry.quantity,
      })),
      subtotal,
      shippingFee,
      grandTotal,
      status: 'pending' as const,
    };

    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      const existing = raw ? (JSON.parse(raw) as unknown[]) : [];
      const nextOrders = Array.isArray(existing)
        ? [newOrder, ...existing]
        : [newOrder];
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(nextOrders));
    } catch {
      // Bỏ qua nếu trình duyệt chặn storage
    }

    // Trừ tồn kho tương ứng cho từng sản phẩm trong đơn
    items.forEach(({ product, quantity }) => {
      const nextStock = Math.max(0, (product.stock ?? 0) - quantity);
      store.handleUpdateProductItem({ ...product, stock: nextStock });
    });

    setOrderSuccessCode(orderId);
    onClearCart();
  };

  return (
    <div className="cart-page">
      {/* Header */}
      <div className="cart-header">
        <div className="cart-header__title-wrap">
          <h1 className="cart-header__title">Giỏ Hàng Của Bạn</h1>
          <span className="cart-header__count">{totalQuantity} sản phẩm</span>
          {items.length > 0 && (
            <button
              type="button"
              className="cart-item__remove"
              onClick={onClearCart}
            >
              Xóa hết sản phẩm
            </button>
          )}
        </div>

        <button
          type="button"
          className="cart-back-btn"
          onClick={onContinueShopping}
        >
          ← Tiếp tục chọn đồ chơi
        </button>
      </div>

      {orderSuccessCode && (
        <div className="cart-success-banner" role="status">
          Đặt hàng thành công! Mã đơn <strong>#{orderSuccessCode}</strong> đã
          được ghi nhận. HappyStore sẽ liên hệ xác nhận sớm nhất.
        </div>
      )}

      {/* Main Cart Content */}
      <div className="cart-layout">
        <div className="cart-items-box">
          {items.length === 0 ? (
            <div className="cart-empty">
              <h2 className="cart-empty__title">Giỏ hàng đang trống</h2>
              <p className="cart-empty__desc">
                Bạn có thể chọn nhanh các sản phẩm gợi ý bên dưới hoặc quay lại
                cửa hàng để khám phá thêm.
              </p>
              <button
                type="button"
                className="about-btn about-btn--primary"
                onClick={onContinueShopping}
              >
                Xem danh sách sản phẩm
              </button>
            </div>
          ) : (
            items.map(({ product, quantity }) => {
              const thumb = product.images?.[0];
              return (
                <article key={product.id} className="cart-item">
                  <div className="cart-item__thumb">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        className="cart-item__img"
                      />
                    ) : (
                      <span>{product.code}</span>
                    )}
                  </div>

                  <div className="cart-item__info">
                    <span className="cart-item__code">Mã: {product.code}</span>
                    <h3 className="cart-item__name">{product.name}</h3>
                    <div className="cart-item__unit-price">
                      Đơn giá: {formatVnd(product.price)} • Còn {product.stock}{' '}
                      trong kho
                    </div>
                  </div>

                  <div className="cart-item__controls">
                    <div className="cart-qty" aria-label="Chỉnh số lượng">
                      <button
                        type="button"
                        className="cart-qty__btn"
                        onClick={() => onUpdateQuantity(product.id, -1)}
                      >
                        −
                      </button>
                      <span className="cart-qty__val">{quantity}</span>
                      <button
                        type="button"
                        className="cart-qty__btn"
                        disabled={quantity >= product.stock}
                        onClick={() => onUpdateQuantity(product.id, 1)}
                      >
                        +
                      </button>
                    </div>

                    <div className="cart-item__subtotal">
                      {formatVnd(product.price * quantity)}
                    </div>

                    <button
                      type="button"
                      className="cart-item__remove"
                      onClick={() => onRemoveItem(product.id)}
                    >
                      Xóa
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Summary & Quick Checkout */}
        <aside className="cart-summary" aria-label="Tóm tắt đơn hàng">
          <h2 className="cart-summary__title">Tóm Tắt Đơn Hàng</h2>

          <div className="cart-summary__row">
            <span>Tạm tính ({totalQuantity} món)</span>
            <span>{formatVnd(subtotal)}</span>
          </div>

          <div className="cart-summary__row">
            <span>Phí vận chuyển (Miễn phí từ 500k)</span>
            <span>{shippingFee === 0 ? 'Miễn phí' : formatVnd(shippingFee)}</span>
          </div>

          <div className="cart-summary__total">
            <span>Tổng thanh toán</span>
            <span>{formatVnd(grandTotal)}</span>
          </div>

          <input
            type="text"
            className="cart-summary__input"
            placeholder="Họ và tên người nhận"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
          />
          <input
            type="tel"
            className="cart-summary__input"
            placeholder="Số điện thoại liên hệ"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
          <input
            type="text"
            className="cart-summary__input"
            placeholder="Địa chỉ giao hàng"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
          />

          <button
            type="button"
            className="cart-checkout-btn"
            disabled={items.length === 0}
            onClick={handleCheckout}
          >
            Xác Nhận Đặt Hàng
          </button>

          {items.length > 0 && (
            <button
              type="button"
              className="cart-clear-btn"
              onClick={onClearCart}
            >
              Xóa hết sản phẩm
            </button>
          )}
        </aside>
      </div>

      {/* Gợi ý thêm sản phẩm ngay trong trang giỏ hàng */}
      {suggestedProducts.length > 0 && (
        <section className="cart-suggest" aria-label="Gợi ý thêm sản phẩm">
          <h2 className="cart-suggest__title">
            Gợi Ý Thêm Sản Phẩm Vào Giỏ
          </h2>
          <div className="product-grid product-grid--fixed-4">
            {suggestedProducts.slice(0, 4).map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                isWishlisted={wishlistIds.includes(item.id)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddProduct}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
// #endregion