import pool from '../config/db.js';

const MESSAGE_FIELDS = `
  id, user_id AS userId, sender_role AS senderRole, topic, body AS text,
  created_at AS createdAt`;

export async function findMessagesByUser(userId, database = pool) {
  const [rows] = await database.query(
    `SELECT ${MESSAGE_FIELDS}
     FROM support_messages
     WHERE user_id = ?
     ORDER BY id ASC`,
    [userId]
  );
  return rows;
}

export async function createMessage(
  { userId, senderRole, topic = null, text },
  database = pool
) {
  const [result] = await database.query(
    `INSERT INTO support_messages (user_id, sender_role, topic, body)
     VALUES (?, ?, ?, ?)`,
    [userId, senderRole, topic, text]
  );
  const [rows] = await database.query(
    `SELECT ${MESSAGE_FIELDS}
     FROM support_messages WHERE id = ?`,
    [result.insertId]
  );
  return rows[0];
}

export async function findConversations(database = pool) {
  const [rows] = await database.query(
    `SELECT
       u.id AS userId,
       u.full_name AS customerName,
       u.email AS customerEmail,
       u.phone AS customerPhone,
       counts.messageCount,
       latest.sender_role AS latestSenderRole,
       latest.body AS latestMessage,
       latest.created_at AS latestMessageAt
     FROM (
       SELECT user_id, COUNT(*) AS messageCount, MAX(id) AS latestMessageId
       FROM support_messages
       GROUP BY user_id
     ) AS counts
     INNER JOIN users AS u ON u.id = counts.user_id
     INNER JOIN support_messages AS latest ON latest.id = counts.latestMessageId
     WHERE u.role = 'customer'
     ORDER BY latest.id DESC`
  );
  return rows;
}

export async function findCustomer(userId, database = pool) {
  const [rows] = await database.query(
    `SELECT id, full_name AS fullName, email
     FROM users WHERE id = ? AND role = 'customer'`,
    [userId]
  );
  return rows[0];
}
