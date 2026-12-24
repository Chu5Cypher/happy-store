import pool from '../config/db.js';

function mapArticle(row) {
  return {
    ...row,
    id: Number(row.id),
    published: Boolean(row.published),
  };
}

const SELECT_NEWS = `SELECT id, title, category, summary, content,
                            cover_image AS coverImage, published,
                            created_at AS createdAt
                     FROM news_articles`;

export async function findPublished(database = pool) {
  const [rows] = await database.query(
    `${SELECT_NEWS} WHERE published = TRUE ORDER BY created_at DESC, id DESC`
  );
  return rows.map(mapArticle);
}

export async function findAllForAdmin(database = pool) {
  const [rows] = await database.query(
    `${SELECT_NEWS} ORDER BY created_at DESC, id DESC`
  );
  return rows.map(mapArticle);
}

export async function create(data, database = pool) {
  const [result] = await database.query(
    `INSERT INTO news_articles
       (title, category, summary, content, cover_image, published)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.category,
      data.summary,
      data.content,
      data.coverImage,
      data.published,
    ]
  );
  const [rows] = await database.query(`${SELECT_NEWS} WHERE id = ?`, [
    result.insertId,
  ]);
  return rows[0] ? mapArticle(rows[0]) : undefined;
}

export async function update(id, data, database = pool) {
  await database.query(
    `UPDATE news_articles
     SET title = ?, category = ?, summary = ?, content = ?,
         cover_image = ?, published = ?
     WHERE id = ?`,
    [
      data.title,
      data.category,
      data.summary,
      data.content,
      data.coverImage,
      data.published,
      id,
    ]
  );
  const [rows] = await database.query(`${SELECT_NEWS} WHERE id = ?`, [id]);
  return rows[0] ? mapArticle(rows[0]) : undefined;
}

export async function remove(id, database = pool) {
  const [result] = await database.query(
    'DELETE FROM news_articles WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}
