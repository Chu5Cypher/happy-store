import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as News from '../src/models/news.model.js';
import * as Review from '../src/models/review.model.js';
import { newsSchema } from '../src/validators/news.schema.js';
import { reviewSchema } from '../src/validators/review.schema.js';

test('news input normalizes an empty cover image and rejects external images', () => {
  const parsed = newsSchema.parse({
    title: 'Tin HappyStore',
    category: 'Hàng mới',
    summary: 'Thông tin sản phẩm mới.',
    content: 'Nội dung tin tức.',
    coverImage: '',
    published: true,
  });

  assert.equal(parsed.coverImage, null);
  assert.equal(
    newsSchema.safeParse({
      ...parsed,
      coverImage: 'https://example.com/image.jpg',
    }).success,
    false
  );
  assert.equal(
    newsSchema.safeParse({
      ...parsed,
      coverImage: '/images/../private.jpg',
    }).success,
    false
  );
});

test('review input validates bounded rating and required comment', () => {
  assert.deepEqual(
    reviewSchema.parse({ rating: '5', comment: 'Sản phẩm tốt.' }),
    { rating: 5, title: '', comment: 'Sản phẩm tốt.' }
  );
  assert.equal(
    reviewSchema.safeParse({ rating: 6, comment: 'Sản phẩm tốt.' }).success,
    false
  );
  assert.equal(
    reviewSchema.safeParse({ rating: 5, comment: ' ' }).success,
    false
  );
});

test('published news query returns mapped articles and keeps unpublished rows out', async () => {
  let queryText = '';
  const database = {
    async query(sql) {
      queryText = sql;
      return [[{
        id: 4,
        title: 'Tin mới',
        published: 1,
        coverImage: null,
      }]];
    },
  };

  const articles = await News.findPublished(database);

  assert.match(queryText, /WHERE published = TRUE/);
  assert.equal(articles[0].id, 4);
  assert.equal(articles[0].published, true);
});

test('news update returns an existing article when MySQL reports no changed values', async () => {
  const database = {
    async query(sql) {
      if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }];
      return [[{
        id: 4,
        title: 'Unchanged article',
        published: 1,
      }]];
    },
  };

  const article = await News.update(4, {}, database);

  assert.equal(article.id, 4);
  assert.equal(article.title, 'Unchanged article');
});

test('review model scopes public reads to approved entries with parameterized product id', async () => {
  let queryText = '';
  let queryValues;
  const database = {
    async query(sql, values) {
      queryText = sql;
      queryValues = values;
      return [[{
        id: 9,
        productId: 3,
        productName: 'HappyStore product',
        authorName: 'Khách hàng',
        rating: '5',
        title: '',
        comment: 'Tốt.',
        createdAt: '2026-12-24',
        approved: 1,
      }]];
    },
  };

  const reviews = await Review.findApprovedByProductId(3, database);

  assert.match(queryText, /r\.approved = TRUE/);
  assert.deepEqual(queryValues, [3]);
  assert.equal(reviews[0].productId, 3);
  assert.equal(reviews[0].rating, 5);
  assert.equal(reviews[0].approved, true);
});

test('review create stores authenticated owner fields through SQL parameters', async () => {
  const calls = [];
  const database = {
    async query(sql, values) {
      calls.push({ sql, values });
      if (sql.startsWith('INSERT')) return [{ insertId: 14 }];
      return [[{
        id: 14,
        productId: 3,
        productName: 'HappyStore product',
        authorName: 'Signed-in customer',
        rating: 4,
        title: 'Nice',
        comment: 'Tốt.',
        createdAt: '2026-12-24',
        approved: 0,
      }]];
    },
  };

  const review = await Review.create({
    productId: 3,
    userId: 21,
    authorName: 'Signed-in customer',
    rating: 4,
    title: 'Nice',
    comment: 'Tốt.',
  }, database);

  assert.match(calls[0].sql, /INSERT INTO product_reviews/);
  assert.deepEqual(calls[0].values, [
    3, 21, 'Signed-in customer', 4, 'Nice', 'Tốt.',
  ]);
  assert.equal(review.id, 14);
  assert.equal(review.approved, false);
});

test('review approval returns an existing review when approval is unchanged', async () => {
  const database = {
    async query(sql) {
      if (sql.startsWith('UPDATE')) return [{ affectedRows: 0 }];
      return [[{
        id: 9,
        productId: 3,
        productName: 'HappyStore product',
        authorName: 'Customer',
        rating: 5,
        title: '',
        comment: 'Tốt.',
        createdAt: '2026-12-24',
        approved: 1,
      }]];
    },
  };

  const review = await Review.setApproval(9, true, database);

  assert.equal(review.id, 9);
  assert.equal(review.approved, true);
});
