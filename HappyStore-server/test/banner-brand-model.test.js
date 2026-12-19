import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Banner from '../src/models/banner.model.js';
import * as Brand from '../src/models/brand.model.js';

test('active banners are ordered and expose their linked product target', async () => {
  const database = {
    async query(sql) {
      assert.match(sql, /WHERE b\.is_active = TRUE/);
      assert.match(sql, /ORDER BY b\.sort_order, b\.id/);
      assert.match(sql, /LEFT JOIN products p ON p\.id = b\.product_id/);
      return [[{
        id: 2,
        title: 'Featured set',
        imageUrl: '/images/lego-tauvutru.jpg',
        targetProductId: '5',
        targetProductCode: 'LGSP001',
        targetProductName: 'Building set',
      }]];
    },
  };

  const banners = await Banner.findAll(database);

  assert.equal(banners[0].id, 2);
  assert.equal(banners[0].targetProductId, 5);
  assert.equal(banners[0].targetProductCode, 'LGSP001');
});

test('brands return only configured logos for the storefront cells', async () => {
  const database = {
    async query(sql) {
      assert.match(sql, /logo_url IS NOT NULL AND logo_url <> ''/);
      assert.match(sql, /LIMIT 8/);
      return [[{
        id: '3',
        name: 'SmartMind',
        logoUrl: '/images/Brand/gen356.png',
      }]];
    },
  };

  const brands = await Brand.findAll(database);

  assert.equal(brands[0].id, 3);
  assert.equal(brands[0].logoUrl, '/images/Brand/gen356.png');
});
