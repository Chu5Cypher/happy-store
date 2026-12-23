import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getPublicProductReviews } from '../../HappyStore-client/src/utils/publicReviews.mjs';

test('public product reviews exclude hidden entries and keep legacy visible entries', () => {
  const reviews = [
    { id: 'public', productId: 7, approved: true },
    { id: 'hidden', productId: '7', approved: false },
    { id: 'legacy', productId: '7' },
    { id: 'other-product', productId: 8, approved: true },
  ];

  assert.deepEqual(
    getPublicProductReviews(reviews, 7).map((review) => review.id),
    ['public', 'legacy']
  );
});
