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
        targetProductImageUrl: '/images/lego-tauvutru.jpg',
      }]];
    },
  };

  const banners = await Banner.findAll(database);

  assert.equal(banners[0].id, 2);
  assert.equal(banners[0].targetProductId, 5);
  assert.equal(banners[0].targetProductCode, 'LGSP001');
  assert.equal(
    banners[0].targetProductImageUrl,
    '/images/lego-tauvutru.jpg'
  );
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

test('admin brand list returns every database brand without requiring a logo', async () => {
  const database = {
    async query(sql) {
      assert.match(sql, /SELECT id, name FROM brands ORDER BY name/);
      assert.doesNotMatch(sql, /LIMIT/);
      assert.doesNotMatch(sql, /logo_url IS NOT NULL/);
      return [[
        { id: '1', name: 'Hasbro' },
        { id: '2', name: 'Local Brand' },
        { id: '3', name: 'LEGO' },
      ]];
    },
  };

  const brands = await Brand.findAllForAdmin(database);

  assert.deepEqual(brands, [
    { id: 1, name: 'Hasbro' },
    { id: 2, name: 'Local Brand' },
    { id: 3, name: 'LEGO' },
  ]);
});

test('admin banner listing includes inactive banners and management fields', async () => {
  const database = {
    async query(sql) {
      assert.match(sql, /b\.is_active AS isActive/);
      assert.doesNotMatch(sql, /WHERE b\.is_active = TRUE/);
      return [[{
        id: '4',
        slug: 'homepage-feature',
        title: 'Featured item',
        targetProductId: null,
        sortOrder: '2',
        isActive: 0,
      }]];
    },
  };

  const banners = await Banner.findAllForAdmin(database);

  assert.equal(banners[0].id, 4);
  assert.equal(banners[0].targetProductId, null);
  assert.equal(banners[0].sortOrder, 2);
  assert.equal(banners[0].isActive, false);
});

test('banner creation checks the linked product and uses parameterized SQL', async () => {
  const queries = [];
  const banner = {
    slug: 'homepage-feature',
    badge: 'NEW',
    title: 'Featured item',
    subtitle: 'A featured item.',
    imageUrl: '/images/banners/feature.png',
    ctaLabel: 'View product',
    targetProductId: 7,
    secondaryCtaLabel: null,
    highlightNote: null,
    sortOrder: 1,
    isActive: true,
  };
  const database = {
    async query(sql, values = []) {
      queries.push({ sql, values });
      if (sql.startsWith('SELECT id FROM products')) return [[{ id: 7 }]];
      if (sql.startsWith('INSERT INTO banners')) return [{ insertId: 9 }];
      return [[{
        id: 9,
        ...banner,
        targetProductId: 7,
        sortOrder: 1,
        isActive: 1,
      }]];
    },
  };

  const created = await Banner.create(banner, database);

  assert.equal(created.id, 9);
  assert.equal(queries.length, 3);
  assert.match(queries[1].sql, /VALUES \(\?, \?, \?, \?, \?, \?, \?, \?, \?, \?, \?\)/);
  assert.equal(queries[1].values[0], banner.slug);
  assert.equal(queries[1].values[6], banner.targetProductId);
});
