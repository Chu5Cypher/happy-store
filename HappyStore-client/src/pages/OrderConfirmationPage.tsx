import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import type { Order } from '../types/api';
import { fetchOrderById } from '../services/orderService';
import { getErrorMessage } from '../services/api';

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export default function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const emailStatus = (
    location.state as { emailStatus?: Order['emailStatus'] } | null
  )?.emailStatus;
  const orderId = Number(id);
  const isInvalidId = !Number.isSafeInteger(orderId) || orderId < 1;
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(!isInvalidId);
  const [error, setError] = useState(isInvalidId ? 'Mã đơn hàng không hợp lệ.' : '');

  useEffect(() => {
    if (isInvalidId) return;

    const controller = new AbortController();
    fetchOrderById(orderId, controller.signal)
      .then((result) => {
        setOrder(result);
        setError('');
      })
      .catch((requestError: unknown) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [orderId, isInvalidId]);

  if (loading) return <p className="order-page-status">Đang tải thông tin đơn hàng...</p>;
  if (error || !order) {
    return (
      <section className="order-page-status" role={error ? 'alert' : 'status'}>
        <h1>Không tải được đơn hàng</h1>
        <p>{error || 'Không tìm thấy đơn hàng.'}</p>
        <Link to="/products">Tiếp tục mua sắm</Link>
      </section>
    );
  }

  return (
    <section className="order-confirmation">
      <h1>Đặt hàng thành công</h1>
      <p>
        Mã đơn hàng <strong>#{order.id}</strong> đã được ghi nhận.
      </p>
      <p>Người nhận: {order.customerName}</p>
      <p>Địa chỉ: {order.address}</p>
      <p>Trạng thái: {order.status}</p>
      {emailStatus === 'sent' && (
        <p role="status">Hóa đơn đã được gửi đến email tài khoản của bạn.</p>
      )}
      {emailStatus === 'failed' && (
        <p role="status">
          Đơn hàng đã được ghi nhận, nhưng hiện chưa gửi được email hóa đơn.
          Vui lòng liên hệ cửa hàng để được hỗ trợ.
        </p>
      )}
      {emailStatus === 'auth_failed' && (
        <p role="alert">
          Gmail từ chối xác thực SMTP. Quản trị viên cần cập nhật Google App
          Password trong cấu hình máy chủ rồi gửi lại hóa đơn.
        </p>
      )}
      {emailStatus === 'not_configured' && (
        <p role="status">Email hóa đơn chưa được cấu hình trên máy chủ.</p>
      )}
      {emailStatus === 'already_attempted' && (
        <p role="status">Hệ thống đã tiếp nhận lần gửi hóa đơn trước đó.</p>
      )}
      <div className="order-confirmation__items">
        {order.items.map((item) => (
          <p key={item.productId}>
            {item.name} × {item.quantity}
            <span>{formatVnd(item.unitPrice * item.quantity)}</span>
          </p>
        ))}
      </div>
      <strong className="order-confirmation__total">
        Tổng thanh toán <span>{formatVnd(order.total)}</span>
      </strong>
      <Link to="/products">Tiếp tục mua sắm</Link>
    </section>
  );
}
