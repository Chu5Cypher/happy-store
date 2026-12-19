import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mapProduct } from '../src/models/product.model.js';

test('database product rows map to the HappyStore ProductItem contract', () => {
  const product = mapProduct({
    id: 8,
    code: 'LGSP002',
    name: 'Bộ khối nam châm',
    brand: 'WonderCube',
    categoryCode: 'LG',
    price: 329000,
    originalPrice: 389000,
    discountPercent: null,
    promoTag: 'Tặng kèm sách mẫu',
    isNew: 1,
    isHot: 1,
    ageGroup: '3-6',
    minAge: 3,
    maxAge: 6,
    stock: 14,
    imageUrl: '/images/lego-ferrari.jpg',
    imagesJson: '["/images/lego-ferrari.jpg","/images/subimages/sub-lego-ferrari.jpg"]',
    description: 'Sản phẩm HappyStore.',
  });

  assert.deepEqual(product.images, [
    '/images/lego-ferrari.jpg',
    '/images/subimages/sub-lego-ferrari.jpg',
  ]);
  assert.equal(product.categoryCode, 'LG');
  assert.equal(product.brand, 'WonderCube');
  assert.equal(product.isNew, true);
  assert.equal(product.price, 329000);
});

test('product mapping falls back to the primary image and handles nullable columns', () => {
  const product = mapProduct({
    id: 1,
    code: 'TTSP001',
    name: 'Bộ cờ tư duy',
    categoryCode: 'TT',
    price: 240000,
    stock: 0,
    imageUrl: '/images/rubik.jpg',
    imagesJson: null,
  });

  assert.deepEqual(product.images, ['/images/rubik.jpg']);
  assert.equal(product.brand, undefined);
  assert.equal(product.originalPrice, undefined);
});
