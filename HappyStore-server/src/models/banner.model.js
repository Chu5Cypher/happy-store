import pool from '../config/db.js';

export async function findAll(database = pool) {
  const [rows] = await database.query(
    `SELECT b.id, b.slug, b.badge, b.title, b.subtitle,
            b.image_url AS imageUrl, b.cta_label AS ctaLabel,
            b.product_id AS targetProductId,
            p.code AS targetProductCode, p.name AS targetProductName,
            b.secondary_cta_label AS secondaryCtaLabel,
            b.highlight_note AS highlightNote
     FROM banners b
     LEFT JOIN products p ON p.id = b.product_id
     WHERE b.is_active = TRUE
     ORDER BY b.sort_order, b.id`
  );
  return rows.map((row) => ({
    ...row,
    id: Number(row.id),
    targetProductId:
      row.targetProductId == null ? null : Number(row.targetProductId),
  }));
}
