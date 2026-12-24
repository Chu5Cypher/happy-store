import pool from '../config/db.js';

function mapReview(row) {
  return {
    id: Number(row.id),
    productId: Number(row.productId),
    productName: row.productName,
    authorName: row.authorName,
    rating: Number(row.rating),
    title: row.title,
    comment: row.comment,
    createdAt: row.createdAt,
    approved: Boolean(row.approved),
  };
}

const SELECT_REVIEW = `SELECT r.id, r.product_id AS productId,
                              p.name AS productName,
                              r.author_name AS authorName,
                              r.rating, r.title, r.comment,
                              r.created_at AS createdAt,
                              r.approved
                       FROM product_reviews r
                       JOIN products p ON p.id = r.product_id`;

export async function findApprovedByProductId(productId, database = pool) {
  const [rows] = await database.query(
    `${SELECT_REVIEW}
     WHERE r.product_id = ? AND r.approved = TRUE
     ORDER BY r.created_at DESC, r.id DESC`,
    [productId]
  );
  return rows.map(mapReview);
}

export async function findAllForAdmin(database = pool) {
  const [rows] = await database.query(
    `${SELECT_REVIEW}
     ORDER BY r.created_at DESC, r.id DESC`
  );
  return rows.map(mapReview);
}

export async function create({ productId, userId, authorName, rating, title, comment }, database = pool) {
  const [result] = await database.query(
    `INSERT INTO product_reviews
       (product_id, user_id, author_name, rating, title, comment)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [productId, userId, authorName, rating, title, comment]
  );
  const [rows] = await database.query(
    `${SELECT_REVIEW} WHERE r.id = ?`,
    [result.insertId]
  );
  return rows[0] ? mapReview(rows[0]) : undefined;
}

export async function setApproval(id, approved, database = pool) {
  await database.query(
    'UPDATE product_reviews SET approved = ? WHERE id = ?',
    [approved, id]
  );
  const [rows] = await database.query(`${SELECT_REVIEW} WHERE r.id = ?`, [id]);
  return rows[0] ? mapReview(rows[0]) : undefined;
}

export async function remove(id, database = pool) {
  const [result] = await database.query(
    'DELETE FROM product_reviews WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}
