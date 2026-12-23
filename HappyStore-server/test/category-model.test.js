import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as Category from '../src/models/category.model.js';

test('category query returns every database category in name order', async () => {
  const rows = [
    { id: 2, code: 'LG', name: 'Lắp ghép' },
    { id: 1, code: 'MH', name: 'Mô hình' },
    { id: 3, code: 'TT', name: 'Trí tuệ' },
    { id: 4, code: 'BB', name: 'Đồ chơi bé' },
    { id: 5, code: 'EDU', name: 'Giáo dục' },
  ];
  const database = {
    async query(sql) {
      assert.match(sql, /SELECT id, code, name FROM categories ORDER BY name/);
      assert.doesNotMatch(sql, /LIMIT|WHERE/);
      return [rows];
    },
  };

  assert.deepEqual(await Category.findAll(database), rows);
});
