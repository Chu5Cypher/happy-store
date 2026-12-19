import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyOrders, type OrderSummary } from '../services/orderService';
import { getErrorMessage } from '../services/api';
import './MyOrdersPage.css';

const ORDER_STATUS: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  done: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
}

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    getMyOrders(controller.signal)
      .then((result) => {
        if (active) setOrders(result);
      })
      .catch((requestError: unknown) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = () => {
    setError('');
    setLoading(true);
    setAttempt((previous) => previous + 1);
  };

  return (
    <section className="my-orders">
      <header className="my-orders__header">
        <div>
          <p className="my-orders__eyebrow">TÀI KHOẢN CỦA BẠN</p>
          <h1>Đơn hàng của tôi</h1>
        </div>
        <Link to="/products">Tiếp tục mua sắm</Link>
      </header>

      {loading && <p role="status">Đang tải đơn hàng...</p>}
      {!loading && error && (
        <div className="my-orders__message" role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>Thử lại</button>
        </div>
      )}
      {!loading && !error && orders.length === 0 && (
        <div className="my-orders__empty">
          <h2>Bạn chưa có đơn hàng nào</h2>
          <p>Đơn hàng sẽ xuất hiện ở đây sau khi bạn đặt hàng thành công.</p>
          <Link to="/products">Khám phá sản phẩm</Link>
        </div>
      )}
      {!loading && !error && orders.length > 0 && (
        <div className="my-orders__list">
          {orders.map((order) => (
            <article className="my-orders__card" key={order.id}>
              <div>
                <span className="my-orders__label">Mã đơn hàng</span>
                <Link to={`/orders/${order.id}`}>#{order.id}</Link>
              </div>
              <div>
                <span className="my-orders__label">Ngày đặt</span>
                <span>{formatDate(order.createdAt)}</span>
              </div>
              <div>
                <span className="my-orders__label">Trạng thái</span>
                <span>{ORDER_STATUS[order.status] ?? order.status}</span>
              </div>
              <div>
                <span className="my-orders__label">Tổng thanh toán</span>
                <strong>{Math.round(order.total).toLocaleString('vi-VN')}đ</strong>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
