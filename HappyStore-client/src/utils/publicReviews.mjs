export function getPublicProductReviews(reviews, productId) {
  return reviews.filter(
    (review) =>
      String(review.productId) === String(productId) &&
      review.approved !== false
  );
}
