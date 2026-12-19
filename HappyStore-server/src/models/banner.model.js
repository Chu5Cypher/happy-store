import pool from '../config/db.js';
import { HttpError } from '../utils/HttpError.js';

const SELECT_BANNERS = `SELECT b.id, b.slug, b.badge, b.title, b.subtitle,
                              b.image_url AS imageUrl,
                              b.cta_label AS ctaLabel,
                              b.product_id AS targetProductId,
                              p.code AS targetProductCode,
                              p.name AS targetProductName,
                              p.image_url AS targetProductImageUrl,
                              b.secondary_cta_label AS secondaryCtaLabel,
                              b.highlight_note AS highlightNote,
                              b.sort_order AS sortOrder,
                              b.is_active AS isActive
                       FROM banners b
                       LEFT JOIN products p ON p.id = b.product_id`;

function mapBanner(row) {
  return {
    ...row,
    id: Number(row.id),
    targetProductId:
      row.targetProductId == null ? null : Number(row.targetProductId),
    sortOrder: Number(row.sortOrder),
    isActive: Boolean(row.isActive),
  };
}

function bannerValues(banner) {
  return [
    banner.slug,
    banner.badge,
    banner.title,
    banner.subtitle,
    banner.imageUrl,
    banner.ctaLabel,
    banner.targetProductId,
    banner.secondaryCtaLabel,
    banner.highlightNote,
    banner.sortOrder,
    banner.isActive,
  ];
}

async function ensureProductExists(productId, database) {
  if (productId == null) return;
  const [rows] = await database.query('SELECT id FROM products WHERE id = ?', [
    productId,
  ]);
  if (!rows[0]) throw new HttpError(400, 'Sản phẩm liên kết không tồn tại');
}

export async function findAll(database = pool) {
  const [rows] = await database.query(
    `${SELECT_BANNERS}
     WHERE b.is_active = TRUE
     ORDER BY b.sort_order, b.id`
  );
  return rows.map(mapBanner);
}

export async function findAllForAdmin(database = pool) {
  const [rows] = await database.query(`${SELECT_BANNERS} ORDER BY b.sort_order, b.id`);
  return rows.map(mapBanner);
}

export async function findById(id, database = pool) {
  const [rows] = await database.query(`${SELECT_BANNERS} WHERE b.id = ?`, [id]);
  return rows[0] ? mapBanner(rows[0]) : undefined;
}

export async function create(banner, database = pool) {
  await ensureProductExists(banner.targetProductId, database);
  const [result] = await database.query(
    `INSERT INTO banners
       (slug, badge, title, subtitle, image_url, cta_label, product_id,
        secondary_cta_label, highlight_note, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    bannerValues(banner)
  );
  return findById(result.insertId, database);
}

export async function update(id, banner, database = pool) {
  await ensureProductExists(banner.targetProductId, database);
  await database.query(
    `UPDATE banners
     SET slug = ?, badge = ?, title = ?, subtitle = ?, image_url = ?,
         cta_label = ?, product_id = ?, secondary_cta_label = ?,
         highlight_note = ?, sort_order = ?, is_active = ?
     WHERE id = ?`,
    [...bannerValues(banner), id]
  );
  return findById(id, database);
}

export async function remove(id, database = pool) {
  const [result] = await database.query('DELETE FROM banners WHERE id = ?', [
    id,
  ]);
  return result.affectedRows > 0;
}
