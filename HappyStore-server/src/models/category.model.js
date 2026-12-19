import pool from '../config/db.js';

export async function findAll() {
  const [rows] = await pool.query(
    'SELECT id, code, name FROM categories ORDER BY name'
  );
  return rows;
}
