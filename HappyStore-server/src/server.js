import app from './app.js';
import pool from './config/db.js';

const port = Number(process.env.PORT || 4000);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('Thiếu JWT_SECRET trong .env (cần ít nhất 32 ký tự)');
}

let databaseReady = true;

try {
  await pool.query('SELECT 1');
} catch (error) {
  databaseReady = false;
  console.error(
    `Không thể kết nối MySQL${error?.code ? ` (${error.code})` : ''}. Kiểm tra cấu hình DB trong .env.`
  );
  await pool.end();
  process.exitCode = 1;
}

if (databaseReady) {
  app.listen(port, () => {
    console.log(`HappyStore API đang chạy tại http://localhost:${port}`);
  });
}
