export interface ReviewVisibilityRecord {
  productId: number | string;
  approved?: boolean;
}

export declare function getPublicProductReviews<T extends ReviewVisibilityRecord>(
  reviews: readonly T[],
  productId: number | string
): T[];
