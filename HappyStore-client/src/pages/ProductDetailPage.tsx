// #region Imports & Types
import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getDiscountPercent, type ProductItem } from '../components/ProductCard';
import { useStore } from '../components/Layout';
import { getErrorMessage } from '../services/api';
import { fetchProductById } from '../services/productApi';
import {
  createProductReview,
  getProductReviews,
} from '../services/reviewService';
import { getPublicProductReviews } from '../utils/publicReviews.mjs';
import './ProductDetailPage.css';

export interface ProductReview {
  id: string;
  productId: number | string;
  author: string;
  rating: number; // 1..5
  title: string;
  comment: string;
  createdAt: string;
  approved?: boolean;
}

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

function renderStars(rating: number): string {
  const rounded = Math.max(1, Math.min(5, Math.round(rating)));
  return '★'.repeat(rounded) + '☆'.repeat(5 - rounded);
}

// #endregion

// #region ProductDetailPage Component
export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    products,
    isLoading,
    currentUser,
    wishlistIds,
    handleToggleWishlist,
    handleAddToCart,
  } = useStore();

  const decodedId = id ? decodeURIComponent(id) : '';
  const productFromStore: ProductItem | null = useMemo(() => {
    if (!decodedId) return null;
    return (
      products.find(
        (p) =>
          String(p.id) === decodedId ||
          p.code.toLowerCase() === decodedId.toLowerCase()
      ) ?? null
    );
  }, [products, decodedId]);

  const [remoteProduct, setRemoteProduct] = useState<{
    id: string;
    product: ProductItem;
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const product =
    productFromStore ??
    (remoteProduct?.id === decodedId ? remoteProduct.product : null);

  useEffect(() => {
    if (!decodedId || productFromStore) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setDetailLoading(true);
      setDetailError('');
    }, 0);
    fetchProductById(decodedId, controller.signal)
      .then((result) => {
        setRemoteProduct({ id: decodedId, product: result });
        setDetailError('');
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setDetailError(getErrorMessage(error));
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [decodedId, productFromStore]);

  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [allReviews, setAllReviews] = useState<ProductReview[]>([]);
  const [reviewResultProductId, setReviewResultProductId] = useState<string | null>(null);
  const [reviewsError, setReviewsError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const reviewProductId = Number(product?.id);

  useEffect(() => {
    if (!Number.isSafeInteger(reviewProductId) || reviewProductId <= 0) return;
    const controller = new AbortController();
    getProductReviews(reviewProductId, controller.signal)
      .then((reviews) => {
        setAllReviews(
          reviews.map((review) => ({
            id: String(review.id),
            productId: review.productId,
            author: review.authorName,
            rating: review.rating,
            title: review.title,
            comment: review.comment,
            createdAt: review.createdAt,
            approved: review.approved,
          }))
        );
        setReviewsError('');
        setReviewResultProductId(String(reviewProductId));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setReviewsError(getErrorMessage(error));
          setReviewResultProductId(String(reviewProductId));
        }
      });
    return () => controller.abort();
  }, [reviewProductId]);

  const [starFilter, setStarFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');

  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveImgIdx(0);
      setStarFilter('all');
      setErrorMsg('');
      setSuccessMsg('');
    }, 0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => window.clearTimeout(timer);
  }, [id]);

  if ((isLoading || detailLoading) && !product) {
    return <p style={{ fontWeight: 700 }}>Đang tải chi tiết sản phẩm...</p>;
  }

  if (detailError || !product) {
    return (
      <section className="wishlist-drawer__empty">
        <h1 className="wishlist-drawer__empty-title">
          {detailError ? 'Không tải được sản phẩm' : 'Không tìm thấy sản phẩm'}
        </h1>
        <p className="wishlist-drawer__empty-desc" style={{ marginBottom: 16 }}>
          {detailError || (
            <>
              Sản phẩm có mã/ID <strong>{id}</strong> không tồn tại hoặc đã ngừng kinh doanh.
            </>
          )}
        </p>
        <Link to="/products" className="detail-back-btn" style={{ display: 'inline-block' }}>
          ← Xem tất cả sản phẩm
        </Link>
      </section>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const productDescription =
    typeof product.description === 'string' && product.description.trim()
      ? product.description
      : 'Đồ chơi chính hãng tại HappyStore, chất liệu an toàn cho bé, thiết kế bền bỉ hỗ trợ phát triển tư duy và khả năng sáng tạo.';

  const galleryImages = [...new Set(product.images ?? [])];

  const currentImage = galleryImages[activeImgIdx] ?? '';
  const discountPct = getDiscountPercent(product);
  const finalPrice =
    discountPct > 0
      ? Math.round((product.price * (100 - discountPct)) / 100)
      : product.price;
  const originalPrice =
    typeof product.originalPrice === 'number' && product.originalPrice > finalPrice
      ? product.originalPrice
      : discountPct > 0
      ? product.price
      : undefined;

  const productReviews = getPublicProductReviews(allReviews, product.id);
  const reviewsLoading =
    Number.isSafeInteger(reviewProductId) &&
    reviewProductId > 0 &&
    reviewResultProductId !== String(reviewProductId);
  const displayedReviewsError =
    !Number.isSafeInteger(reviewProductId) || reviewProductId <= 0
      ? 'Không thể tải đánh giá vì mã sản phẩm không hợp lệ.'
      : reviewResultProductId === String(reviewProductId)
      ? reviewsError
      : '';

  const avgRating =
    productReviews.length === 0
      ? 0
      : Number(
          (
            productReviews.reduce((acc, r) => acc + r.rating, 0) /
            productReviews.length
          ).toFixed(1)
        );

  const displayedReviews = [...(starFilter === 'all'
    ? productReviews
    : productReviews.filter((r) => r.rating === starFilter))].sort((a, b) => {
    if (sortBy === 'highest') return b.rating - a.rating;
    if (sortBy === 'lowest') return a.rating - b.rating;
    return (
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      Number(b.id) - Number(a.id)
    );
  });

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanTitle = title.trim();
    const cleanComment = comment.trim();

    if (!currentUser) {
      setErrorMsg('Vui lòng đăng nhập để gửi đánh giá.');
      navigate('/auth');
      return;
    }
    if (!cleanComment) {
      setErrorMsg('Vui lòng nhập nội dung nhận xét về sản phẩm.');
      return;
    }

    setSubmittingReview(true);
    try {
      const saved = await createProductReview(product.id, {
        rating,
        title: cleanTitle || `Đánh giá ${rating} sao`,
        comment: cleanComment,
      });
      setAllReviews((reviews) => [
        {
          id: String(saved.id),
          productId: saved.productId,
          author: saved.authorName,
          rating: saved.rating,
          title: saved.title,
          comment: saved.comment,
          createdAt: saved.createdAt,
          approved: saved.approved,
        },
        ...reviews,
      ]);
      setReviewResultProductId(String(reviewProductId));
      setTitle('');
      setComment('');
      setRating(5);
      setSuccessMsg(
        saved.approved
          ? 'Đã gửi đánh giá của bạn.'
          : 'Đánh giá đã được gửi và đang chờ quản trị viên duyệt.'
      );
    } catch (error) {
      setErrorMsg(getErrorMessage(error));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="detail-page">
      <div className="detail-topbar">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="detail-back-btn"
        >
          ← Quay lại
        </button>
        <div className="detail-breadcrumb">
          Sản phẩm / {product.categoryCode ?? 'Đồ chơi'} / <strong>{product.code}</strong>
        </div>
      </div>

      <section className="detail-main" aria-label="Thông tin chi tiết sản phẩm">
        <div className="detail-gallery">
          <div className="detail-gallery__stage">
            {currentImage ? (
              <img
                src={currentImage}
                alt={product.name}
                className="detail-gallery__img"
              />
            ) : (
              <div className="detail-gallery__placeholder">
                <strong>{product.code}</strong>
                <span>{product.name}</span>
              </div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div
              className="detail-gallery__all-images"
              aria-label={`Tất cả ảnh của ${product.name}`}
            >
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  aria-label={`Xem ảnh sản phẩm ${idx + 1}`}
                  aria-pressed={idx === activeImgIdx}
                  className={`detail-gallery__image-card ${
                    idx === activeImgIdx ? 'detail-gallery__image-card--active' : ''
                  }`}
                >
                  <img src={src} alt={`${product.name} - ảnh ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-info">
          <div className="detail-badges">
            <span className="detail-badge detail-badge--code">{product.code}</span>
            {product.isNew && (
              <span className="detail-badge detail-badge--new">HÀNG MỚI</span>
            )}
            {product.isHot && (
              <span className="detail-badge detail-badge--hot">HOT</span>
            )}
            {discountPct > 0 && (
              <span className="detail-badge detail-badge--sale">
                -{discountPct}%
              </span>
            )}
          </div>

          <h1 className="detail-title">{product.name}</h1>

          <div className="detail-rating-summary-inline">
            <span className="detail-stars">
              {renderStars(productReviews.length > 0 ? avgRating : 5)}
            </span>
            <span>
              {productReviews.length > 0
                ? `${avgRating}/5 (${productReviews.length} đánh giá)`
                : 'Chưa có đánh giá'}
            </span>
          </div>

          <div className="detail-price-box">
            <span className="detail-price-current">{formatVnd(finalPrice)}</span>
            {originalPrice && (
              <span className="detail-price-old">{formatVnd(originalPrice)}</span>
            )}
          </div>

          <div className="detail-meta-list">
            <div className="detail-meta-item">
              <span>Thương hiệu: </span>
              {product.brand || 'HappyStore'}
            </div>
            <div className="detail-meta-item">
              <span>Tình trạng: </span>
              {product.stock > 0 ? `Còn ${product.stock} sản phẩm` : 'Hết hàng'}
            </div>
            <div className="detail-meta-item">
              <span>Độ tuổi gợi ý: </span>
              {product.ageGroup
                ? `${product.ageGroup} tuổi`
                : product.minAge
                ? `Từ ${product.minAge} tuổi`
                : 'Mọi lứa tuổi'}
            </div>
            <div className="detail-meta-item">
              <span>Mã danh mục: </span>
              {product.categoryCode || 'Tổng hợp'}
            </div>
          </div>

          <p className="detail-desc">{productDescription}</p>

          <div className="detail-actions">
            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={(e: MouseEvent<HTMLButtonElement>) =>
                handleAddToCart(product, e)
              }
              className="detail-add-btn"
            >
              {product.stock > 0 ? 'Thêm Vào Giỏ Hàng' : 'Tạm Hết Hàng'}
            </button>

            <button
              type="button"
              onClick={() => handleToggleWishlist(product)}
              className={`detail-wish-btn ${
                isWishlisted ? 'detail-wish-btn--active' : ''
              }`}
            >
              {isWishlisted ? '♥ Đã yêu thích' : '♡ Yêu thích'}
            </button>
          </div>
        </div>
      </section>

      <section className="reviews-section" aria-label="Đánh giá sản phẩm">
        <div className="reviews-box">
          <div className="reviews-box__header">
            <h2 className="reviews-box__title">
              Đánh Giá Từ Khách Hàng ({productReviews.length})
            </h2>

            <div className="reviews-score-card">
              <div className="reviews-score-card__avg">
                {productReviews.length > 0 ? `${avgRating}/5` : '—'}
              </div>
              <div>
                <div className="detail-stars">
                  {renderStars(productReviews.length > 0 ? avgRating : 5)}
                </div>
                <div className="reviews-score-card__sub">
                  {productReviews.length} lượt nhận xét
                </div>
              </div>
            </div>
          </div>

          <div className="reviews-filters">
            <div className="reviews-star-pills">
              <button
                type="button"
                onClick={() => setStarFilter('all')}
                className={`reviews-pill ${
                  starFilter === 'all' ? 'reviews-pill--active' : ''
                }`}
              >
                Tất cả ({productReviews.length})
              </button>
              {[5, 4, 3, 2, 1].map((star) => {
                const count = productReviews.filter(
                  (r) => r.rating === star
                ).length;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setStarFilter(star)}
                    className={`reviews-pill ${
                      starFilter === star ? 'reviews-pill--active' : ''
                    }`}
                  >
                    {star}★ ({count})
                  </button>
                );
              })}
            </div>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'newest' | 'highest' | 'lowest')
              }
              aria-label="Sắp xếp đánh giá"
              className="reviews-sort-select"
            >
              <option value="newest">Mới nhất</option>
              <option value="highest">Điểm cao nhất</option>
              <option value="lowest">Điểm thấp nhất</option>
            </select>
          </div>

          {reviewsLoading ? (
            <p role="status">Đang tải đánh giá...</p>
          ) : displayedReviewsError ? (
            <div className="auth-error" role="alert">{displayedReviewsError}</div>
          ) : displayedReviews.length === 0 ? (
            <div className="wishlist-drawer__empty">
              <p className="wishlist-drawer__empty-title">
                Chưa có đánh giá nào khớp bộ lọc
              </p>
              <p className="wishlist-drawer__empty-desc">
                Hãy là người đầu tiên chia sẻ cảm nhận về sản phẩm này ở khung
                bên cạnh.
              </p>
            </div>
          ) : (
            <div className="reviews-list">
              {displayedReviews.map((rev) => (
                <article key={rev.id} className="review-item">
                  <div className="review-item__top">
                    <span className="review-item__author">{rev.author}</span>
                    <span className="review-item__date">{rev.createdAt}</span>
                  </div>
                  <div className="detail-stars">{renderStars(rev.rating)}</div>
                  <h3 className="review-item__title">{rev.title}</h3>
                  <p className="review-item__comment">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="review-form-card">
          <h2 className="review-form-card__title">Viết Đánh Giá Sản Phẩm</h2>
          <p className="review-form-card__desc">
            Chia sẻ trải nghiệm thực tế của bạn để giúp các phụ huynh khác dễ
            chọn đồ chơi cho bé.
          </p>
          {!currentUser && (
            <p className="review-form-card__desc">
              Bạn cần <Link to="/auth">đăng nhập</Link> để gửi đánh giá.
            </p>
          )}

          <form onSubmit={handleSubmitReview} className="review-form">
            <div className="auth-field">
              <label className="auth-field__label" htmlFor="review-author">
                Tên của bạn *
              </label>
              <input
                id="review-author"
                type="text"
                className="auth-field__input"
                value={currentUser?.fullName ?? ''}
                readOnly
                disabled={!currentUser}
              />
            </div>

            <div className="auth-field">
              <span className="auth-field__label">Chọn số sao *</span>
              <div className="star-picker" role="group" aria-label="Chọn số sao">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`star-picker__btn ${
                      rating === star ? 'star-picker__btn--active' : ''
                    }`}
                  >
                    {star} ★
                  </button>
                ))}
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="review-title">
                Tiêu đề tóm tắt
              </label>
              <input
                id="review-title"
                type="text"
                className="auth-field__input"
                placeholder="Ví dụ: Màu sắc đẹp, bé rất thích"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="auth-field">
              <label className="auth-field__label" htmlFor="review-comment">
                Nội dung đánh giá *
              </label>
              <textarea
                id="review-comment"
                className="review-textarea"
                placeholder="Nhận xét về chất liệu, độ an toàn, độ bền hoặc đóng gói..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            {errorMsg && (
              <div className="auth-error" role="alert">
                {errorMsg}
              </div>
            )}

            {successMsg && (
              <div className="review-success" role="status">
                {successMsg}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={submittingReview || !currentUser}
            >
              {submittingReview ? 'Đang gửi...' : 'Gửi Đánh Giá'}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default ProductDetailPage;
// #endregion