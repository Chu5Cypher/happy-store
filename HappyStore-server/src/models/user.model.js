import pool from '../config/db.js';

const PUBLIC_FIELDS = `
  id, full_name AS fullName, email, phone, address, role, locked,
  created_at AS createdAt`;

export async function findByEmail(email, database = pool) {
  const [rows] = await database.query(
    `SELECT ${PUBLIC_FIELDS}, password_hash AS passwordHash,
            google_subject AS googleSubject
     FROM users WHERE email = ?`,
    [email]
  );
  return rows[0];
}

export async function findByGoogleSubject(subject, database = pool) {
  const [rows] = await database.query(
    `SELECT ${PUBLIC_FIELDS} FROM users WHERE google_subject = ?`,
    [subject]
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

export async function createGoogleAccount(
  { fullName, email, googleSubject },
  database = pool
) {
  const [result] = await database.query(
    `INSERT INTO users
       (full_name, email, password_hash, google_subject, role)
     VALUES (?, ?, NULL, ?, 'customer')`,
    [fullName, email, googleSubject]
  );
  return findById(result.insertId, database);
}
