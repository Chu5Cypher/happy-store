import pool from '../config/db.js';

export async function claim(orderId, database = pool) {
  const [result] = await database.query(
    `INSERT IGNORE INTO order_email_deliveries (order_id, status)
     VALUES (?, 'sending')`,
    [orderId]
  );
  return result.affectedRows === 1;
}

export async function markSent(orderId, database = pool) {
  await database.query(
    `UPDATE order_email_deliveries
     SET status = 'sent', updated_at = CURRENT_TIMESTAMP
     WHERE order_id = ? AND status = 'sending'`,
    [orderId]
  );
}

export async function markFailed(orderId, errorCode, database = pool) {
  await database.query(
    `UPDATE order_email_deliveries
     SET status = 'failed', error_code = ?, updated_at = CURRENT_TIMESTAMP
     WHERE order_id = ? AND status = 'sending'`,
    [typeof errorCode === 'string' ? errorCode.slice(0, 100) : null, orderId]
  );
}
