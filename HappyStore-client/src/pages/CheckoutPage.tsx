import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../components/Layout';
import { useAuth } from '../hooks/useAuth';
import { createOrder } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import './CheckoutPage.css';

interface CheckoutForm {
  customerName: string;
  phone: string;
  address: string;
  note: string;
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cartItems, handleClearCart, refreshProducts } = useStore();
  const { user } = useAuth();
  const [form, setForm] = useState<CheckoutForm>({
    customerName: user?.fullName ?? '',
    phone: user?.phone ?? '',
    address: user?.address ?? '',
    note: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const idempotencyKey = useRef<{ fingerprint: string; key: string } | null>(
    null
  );

  const subtotal = cartItems.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 500000 ? 0 : 30000;

  if (cartItems.length === 0) {
    return (
      <section className="checkout-page">
        <p>Giỏ hàng đang trống.</p>
        <Link to="/products">← Tiếp tục mua sắm</Link>
      </section>
    );
  }

  const updateField = (field: keyof CheckoutForm, value: string) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (form.customerName.trim().length < 2) {
      setError('Vui lòng nhập họ tên người nhận.');
      return;
    }
    if (!/^0\d{9}$/.test(form.phone.trim())) {
      setError('Số điện thoại gồm 10 số, bắt đầu bằng 0.');
      return;
    }
    if (form.address.trim().length < 5) {
      setError('Vui lòng nhập địa chỉ giao hàng.');
      return;
    }
    if (cartItems.some((item) => !Number.isSafeInteger(Number(item.product.id)))) {
      setError('Giỏ hàng có sản phẩm không hợp lệ. Vui lòng tải lại sản phẩm.');
      return;
    }

    setSubmitting(true);
    try {
      const orderInput = {
        customerName: form.customerName.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        note: form.note.trim() || undefined,
        items: cartItems.map((item) => ({
          productId: Number(item.product.id),
          quantity: item.quantity,
        })),
      };
      const fingerprint = JSON.stringify(orderInput);
      if (idempotencyKey.current?.fingerprint !== fingerprint) {
        idempotencyKey.current = { fingerprint, key: crypto.randomUUID() };
      }
      const order = await createOrder({
        ...orderInput,
        idempotencyKey: idempotencyKey.current.key,
      });
      idempotencyKey.current = null;
      handleClearCart();
      void refreshProducts();
      navigate(`/orders/${order.id}`, {
        replace: true,
        state: { emailStatus: order.emailStatus },
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkout-page">
      <form className="checkout-form" onSubmit={handleSubmit} noValidate>
        <h1>Thông tin giao hàng</h1>
        <label>
          Họ và tên người nhận *
          <input
            required
            value={form.customerName}
            onChange={(event) => updateField('customerName', event.target.value)}
          />
        </label>
        <label>
          Số điện thoại *
          <input
            required
            type="tel"
            inputMode="numeric"
            value={form.phone}
            onChange={(event) => updateField('phone', event.target.value)}
          />
        </label>
        <label>
          Địa chỉ giao hàng *
          <textarea
            required
            rows={3}
            value={form.address}
            onChange={(event) => updateField('address', event.target.value)}
          />
        </label>
        <label>
          Ghi chú
          <textarea
            rows={2}
            value={form.note}
            onChange={(event) => updateField('note', event.target.value)}
          />
        </label>
        {error && <p className="checkout-error" role="alert">{error}</p>}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Đang gửi đơn...' : 'Xác nhận đặt hàng'}
        </button>
      </form>

      <aside className="checkout-summary">
        <h2>Đơn hàng ({cartItems.length} sản phẩm)</h2>
        {cartItems.map(({ product, quantity }) => (
          <p key={product.id}>
            {product.name} × {quantity}
            <span>{Math.round(product.price * quantity).toLocaleString('vi-VN')}đ</span>
          </p>
        ))}
        <p>
          Phí giao hàng
          <span>{shippingFee === 0 ? 'Miễn phí' : `${shippingFee.toLocaleString('vi-VN')}đ`}</span>
        </p>
        <strong>
          Tổng thanh toán
          <span>{(subtotal + shippingFee).toLocaleString('vi-VN')}đ</span>
        </strong>
      </aside>
    </div>
  );
}
