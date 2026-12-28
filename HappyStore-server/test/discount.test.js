import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDiscountPrices } from '../src/models/discount.model.js';
import { discountSchema } from '../src/validators/discount.schema.js';

test('computeDiscountPrices calculates percent and fixed discounts correctly', () => {
  const pct = computeDiscountPrices(200000, 'percent', 25);
  assert.deepEqual(pct, {
    originalPrice: 200000,
    salePrice: 150000,
    discountPercent: 25,
  });

  const fixed = computeDiscountPrices(200000, 'fixed', 50000);
  assert.deepEqual(fixed, {
    originalPrice: 200000,
    salePrice: 150000,
    discountPercent: 25,
  });
});

test('computeDiscountPrices rejects invalid percent and over-discount fixed amount', () => {
  assert.throws(() => computeDiscountPrices(100000, 'percent', 0));
  assert.throws(() => computeDiscountPrices(100000, 'percent', 100));
  assert.throws(() => computeDiscountPrices(100000, 'fixed', 100000));
});

test('discountSchema validates date ranges and percent bounds', () => {
  const ok = discountSchema.safeParse({
    productId: 1,
    name: 'Sale cuối tuần',
    discountType: 'percent',
    discountValue: 20,
    promoTag: 'Flash Sale',
    startsAt: '2026-12-28T08:00:00',
    endsAt: '2026-12-30T23:59:59',
    isActive: true,
  });
  assert.equal(ok.success, true);

  const badDates = discountSchema.safeParse({
    productId: 1,
    discountType: 'percent',
    discountValue: 20,
    startsAt: '2026-12-30T08:00:00',
    endsAt: '2026-12-28T08:00:00',
    isActive: true,
  });
  assert.equal(badDates.success, false);

  const badPercent = discountSchema.safeParse({
    productId: 1,
    discountType: 'percent',
    discountValue: 120,
    isActive: true,
  });
  assert.equal(badPercent.success, false);
});
