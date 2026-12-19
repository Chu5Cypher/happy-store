import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { adminProvisionSchema } from '../validators/admin.schema.js';

try {
  const credentials = adminProvisionSchema.parse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
    fullName: process.env.ADMIN_FULL_NAME,
  });
  const passwordHash = await bcrypt.hash(credentials.password, 10);

  await pool.query(
    `INSERT INTO users (full_name, email, password_hash, role, locked)
     VALUES (?, ?, ?, 'admin', FALSE)
     ON DUPLICATE KEY UPDATE
       full_name = VALUES(full_name),
       password_hash = VALUES(password_hash),
       role = 'admin',
       locked = FALSE`,
    [credentials.fullName, credentials.email, passwordHash]
  );
  console.log(`Admin account created or updated: ${credentials.email}`);
} catch (error) {
  if (error.issues) {
    console.error(
      'Admin provisioning input is invalid:',
      error.issues.map((issue) => issue.message).join('; ')
    );
  } else {
    console.error('Admin provisioning failed', { code: error.code });
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
