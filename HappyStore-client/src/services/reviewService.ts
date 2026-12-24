import { apiRequest } from './api';

export interface ProductReview {
  id: number;
  productId: number;
  productName: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  approved: boolean;
}

export function getProductReviews(
  productId: number | string,
  signal?: AbortSignal
) {
  return apiRequest<ProductReview[]>(
    `/reviews/products/${encodeURIComponent(productId)}`,
    { signal }
  );
}

export function createProductReview(
  productId: number | string,
  input: { rating: number; title: string; comment: string }
) {
  return apiRequest<ProductReview>(
    `/reviews/products/${encodeURIComponent(productId)}`,
    { method: 'POST', body: JSON.stringify(input) }
  );
}

export function getAdminReviews(signal?: AbortSignal) {
  return apiRequest<ProductReview[]>('/reviews/admin', { signal });
}

export function updateReviewApproval(id: number, approved: boolean) {
  return apiRequest<ProductReview>(`/reviews/${id}/approval`, {
    method: 'PATCH',
    body: JSON.stringify({ approved }),
  });
}

export function deleteReview(id: number) {
  return apiRequest<void>(`/reviews/${id}`, { method: 'DELETE' });
}
