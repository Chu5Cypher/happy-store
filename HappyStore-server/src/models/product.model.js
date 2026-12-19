import pool from '../config/db.js';
import { HttpError } from '../utils/HttpError.js';

const SELECT_PRODUCT = `
  SELECT p.id, p.code, p.name, b.name AS brand, c.code AS categoryCode,
         p.price, p.original_price AS originalPrice,
         p.discount_percent AS discountPercent, p.promo_tag AS promoTag,
         p.is_new AS isNew, p.is_hot AS isHot, p.age_group AS ageGroup,
         p.min_age AS minAge, p.max_age AS maxAge, p.stock,
         p.image_url AS imageUrl, p.images_json AS imagesJson, p.description
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = p.brand_id`;

const ORDER_BY = Object.freeze({
  newest: 'p.id DESC',
  price_asc: 'p.price ASC, p.id DESC',
  price_desc: 'p.price DESC, p.id DESC',
});

export function mapProduct(row) {
  let images = row.imagesJson;
  if (typeof images === 'string') {
    try {
      images = JSON.parse(images);
    } catch {
      images = [];
    }
  }
  if (!Array.isArray(images)) images = [];
  images = images.filter((image) => typeof image === 'string' && image.trim());
  if (row.imageUrl && !images.includes(row.imageUrl)) {
    images.unshift(row.imageUrl);
  }

  return {
    id: row.id,
    code: row.code,
    name: row.name,
    brand: row.brand ?? undefined,
    categoryCode: row.categoryCode,
    price: Number(row.price),
    originalPrice: row.originalPrice == null ? undefined : Number(row.originalPrice),
    discountPercent:
      row.discountPercent == null ? undefined : Number(row.discountPercent),
    promoTag: row.promoTag ?? undefined,
    isNew: Boolean(row.isNew),
    isHot: Boolean(row.isHot),
    ageGroup: row.ageGroup ?? undefined,
    minAge: row.minAge == null ? undefined : Number(row.minAge),
    maxAge: row.maxAge == null ? undefined : Number(row.maxAge),
    stock: Number(row.stock),
    images,
    description: row.description ?? '',
  };
}

async function findCategoryId(categoryCode, executor) {
  const [rows] = await executor.query(
    'SELECT id FROM categories WHERE code = ?',
    [categoryCode]
  );
  if (!rows[0]) throw new HttpError(400, 'Danh mục không tồn tại');
  return rows[0].id;
}

async function findBrandId(name, executor) {
  if (!name?.trim()) return null;
  const [result] = await executor.query(
    `INSERT INTO brands (name) VALUES (?)
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [name.trim()]
  );
  return result.insertId;
}

function productValues(data, brandId, categoryId) {
  const images = Array.isArray(data.images) ? data.images : [];
  return [
    data.code,
    data.name,
    brandId,
    categoryId,
    data.price,
    data.originalPrice ?? null,
    data.discountPercent ?? null,
    data.promoTag ?? null,
    data.description ?? '',
    data.stock,
    Boolean(data.isNew),
    Boolean(data.isHot),
    data.ageGroup ?? null,
    data.minAge ?? null,
    data.maxAge ?? null,
    images[0] ?? null,
    JSON.stringify(images),
  ];
}

export async function findAll({
  keyword,
  categoryId,
  categoryCode,
  ageGroup,
  priceMin,
  priceMax,
  inStock,
  sort = 'newest',
  page = 1,
  limit = 50,
}) {
  const where = [];
  const params = [];

  if (keyword) {
    where.push('(p.name LIKE ? OR p.code LIKE ? OR b.name LIKE ?)');
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
  }
  if (categoryId) {
    where.push('p.category_id = ?');
    params.push(categoryId);
  }
  if (categoryCode) {
    where.push('c.code = ?');
    params.push(categoryCode);
  }
  if (ageGroup) {
    where.push('p.age_group = ?');
    params.push(ageGroup);
  }
  if (priceMin != null) {
    where.push('p.price >= ?');
    params.push(priceMin);
  }
  if (priceMax != null) {
    where.push('p.price <= ?');
    params.push(priceMax);
  }
  if (inStock) where.push('p.stock > 0');

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const fromSql = `FROM products p
    JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id`;
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    `${SELECT_PRODUCT} ${whereSql} ORDER BY ${ORDER_BY[sort]} LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total ${fromSql} ${whereSql}`,
    params
  );
  const total = Number(countRows[0].total);

  return {
    items: rows.map(mapProduct),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function findById(id) {
  const [rows] = await pool.query(`${SELECT_PRODUCT} WHERE p.id = ?`, [id]);
  return rows[0] ? mapProduct(rows[0]) : undefined;
}

export async function create(data) {
  const categoryId = await findCategoryId(data.categoryCode, pool);
  const brandId = await findBrandId(data.brand, pool);
  const [result] = await pool.query(
    `INSERT INTO products
       (code, name, brand_id, category_id, price, original_price,
        discount_percent, promo_tag, description, stock, is_new, is_hot,
        age_group, min_age, max_age, image_url, images_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    productValues(data, brandId, categoryId)
  );
  return findById(result.insertId);
}

export async function update(id, data) {
  if (!(await findById(id))) return undefined;
  const categoryId = await findCategoryId(data.categoryCode, pool);
  const brandId = await findBrandId(data.brand, pool);
  await pool.query(
    `UPDATE products
     SET code = ?, name = ?, brand_id = ?, category_id = ?, price = ?,
         original_price = ?, discount_percent = ?, promo_tag = ?,
         description = ?, stock = ?, is_new = ?, is_hot = ?, age_group = ?,
         min_age = ?, max_age = ?, image_url = ?, images_json = ?
     WHERE id = ?`,
    [...productValues(data, brandId, categoryId), id]
  );
  return findById(id);
}

export async function remove(id) {
  const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
