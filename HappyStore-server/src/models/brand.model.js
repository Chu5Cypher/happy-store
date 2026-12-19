import pool from '../config/db.js';

export async function findAll(database = pool) {
  const [rows] = await database.query(
    `SELECT id, name, logo_url AS logoUrl
     FROM brands
     WHERE logo_url IS NOT NULL AND logo_url <> ''
     ORDER BY name
     LIMIT 8`
  );
  return rows.map((row) => ({ ...row, id: Number(row.id) }));
}
