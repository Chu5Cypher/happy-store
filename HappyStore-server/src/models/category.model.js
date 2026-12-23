import pool from '../config/db.js';

export async function findAll(database = pool) {
  const [rows] = await database.query(
    'SELECT id, code, name FROM categories ORDER BY name'
  );
  return rows;
}
