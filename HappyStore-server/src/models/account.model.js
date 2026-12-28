import pool from '../config/db.js';

const SELECT_CART = `SELECT ci.id,
                            ci.product_id AS productId,
                            ci.quantity,
                            p.code,
                            p.name,
                            p.brand_id AS brandId,
                            p.category_id AS categoryId,
                            p.price,
                            p.original_price AS originalPrice,
                            p.discount_percent AS discountPercent,
                            p.promo_tag AS promoTag,
                            p.description,
                            p.stock,
                            p.is_new AS isNew,
                            p.is_hot AS isHot,
                            p.age_group AS ageGroup,
                            p.min_age AS minAge,
                            p.max_age AS maxAge,
                            p.image_url AS imageUrl
                     FROM cart_items ci
                     JOIN products p ON p.id = ci.product_id
                     WHERE ci.user_id = ?`;

const mapCartItem = (row) => ({
  id: Number(row.id),
  productId: Number(row.productId),
  quantity: Number(row.quantity),
  product: {
    id: Number(row.productId),
    code: row.code,
    name: row.name,
    brand: row.brandId ?? undefined,
    categoryCode: row.categoryId ?? undefined,
    price: Number(row.price),
    originalPrice: row.originalPrice == null ? undefined : Number(row.originalPrice),
    discountPercent: row.discountPercent == null ? undefined : Number(row.discountPercent),
    promoTag: row.promoTag ?? undefined,
    description: row.description ?? undefined,
    stock: Number(row.stock),
    isNew: Boolean(row.isNew),
    isHot: Boolean(row.isHot),
    ageGroup: row.ageGroup ?? undefined,
    minAge: row.minAge == null ? undefined : Number(row.minAge),
    maxAge: row.maxAge == null ? undefined : Number(row.maxAge),
    imageUrl: row.imageUrl ?? undefined,
  },
});

export async function getCart(userId, database = pool) {
  const [rows] = await database.query(SELECT_CART, [userId]);
  return rows.map(mapCartItem);
}

export async function setCart(userId, items, database = pool) {
  await database.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
  const valid = (items ?? []).filter(
    (item) =>
      item && Number.isFinite(item.productId) && Number.isFinite(item.quantity)
  );
  if (valid.length === 0) {
    return [];
  }
  const values = valid.map((item) => [
    userId,
    Number(item.productId),
    Math.max(1, Math.floor(Number(item.quantity))),
  ]);
  await database.query(
    `INSERT INTO cart_items (user_id, product_id, quantity) VALUES ?`,
    [values]
  );
  return getCart(userId, database);
}

export async function getWishlist(userId, database = pool) {
  const [rows] = await database.query(
    'SELECT product_id FROM wishlist_items WHERE user_id = ? ORDER BY id',
    [userId]
  );
  return rows.map((row) => Number(row.product_id));
}

export async function setWishlist(userId, productIds, database = pool) {
  await database.query(
    'DELETE FROM wishlist_items WHERE user_id = ?',
    [userId]
  );
  const valid = [...new Set((productIds ?? []).map((id) => Number(id)))].filter(
    (id) => Number.isFinite(id)
  );
  if (valid.length === 0) {
    return [];
  }
  const values = valid.map((id) => [userId, id]);
  await database.query(
    `INSERT INTO wishlist_items (user_id, product_id) VALUES ?`,
    [values]
  );
  return getWishlist(userId, database);
}