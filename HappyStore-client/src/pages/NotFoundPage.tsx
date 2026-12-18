// src/pages/NotFoundPage.tsx
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="wishlist-drawer__empty">
      <h1 className="wishlist-drawer__empty-title">404 — Không tìm thấy trang</h1>
      <p className="wishlist-drawer__empty-desc" style={{ marginBottom: 16 }}>
        Đường dẫn bạn truy cập không tồn tại trên HappyStore.
      </p>
      <Link to="/" className="detail-back-btn" style={{ display: 'inline-block' }}>
        ← Về trang chủ
      </Link>
    </section>
  );
}