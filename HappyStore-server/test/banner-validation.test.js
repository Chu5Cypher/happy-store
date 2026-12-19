import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bannerSchema } from '../src/validators/banner.schema.js';

const validBanner = {
  slug: 'homepage-feature',
  badge: 'HÀNG MỚI',
  title: 'Sản phẩm nổi bật',
  subtitle: 'Khám phá sản phẩm mới của HappyStore.',
  imageUrl: '/images/banners/hot-wheels-bmw-m4-gt3.png',
  ctaLabel: 'Xem sản phẩm',
  targetProductId: 7,
  secondaryCtaLabel: 'Khám phá thêm',
  highlightNote: null,
  sortOrder: 1,
  isActive: true,
};

test('banner input accepts local images and nullable product links', () => {
  const parsed = bannerSchema.parse({
    ...validBanner,
    targetProductId: '',
    secondaryCtaLabel: '',
  });

  assert.equal(parsed.targetProductId, null);
  assert.equal(parsed.secondaryCtaLabel, null);
});

test('banner input rejects unsafe image schemes, invalid slugs, and bad order values', () => {
  for (const changes of [
    { imageUrl: 'javascript:alert(1)' },
    { slug: 'Homepage Feature' },
    { sortOrder: -1 },
  ]) {
    assert.equal(bannerSchema.safeParse({ ...validBanner, ...changes }).success, false);
  }
});
