import pool from '../config/db.js';

const PUBLIC_FIELDS = `
  id, full_name AS fullName, email, phone, address, role, locked,
  created_at AS createdAt`;

export async function findByEmail(email, database = pool) {
  const [rows] = await database.query(
    `SELECT ${PUBLIC_FIELDS}, password_hash AS passwordHash
     FROM users WHERE email = ?`,
    [email]
  );
  return rows[0];
}

export async function findById(id, database = pool) {
  const [rows] = await database.query(
    `SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`,
    [id]
  );
  return rows[0];
}

export async function create(
  { fullName, email, phone = null, address = null, passwordHash },
  database = pool
) {
  const [result] = await database.query(
    `INSERT INTO users (full_name, email, phone, address, password_hash, role)
     VALUES (?, ?, ?, ?, ?, 'customer')`,
    [fullName, email, phone, address, passwordHash]
  );
  return findById(result.insertId, database);
}
