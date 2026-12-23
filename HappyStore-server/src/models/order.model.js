import pool from '../config/db.js';
import { HttpError } from '../utils/HttpError.js';

export async function create(
  {
    customerName,
    phone,
    address,
    note = '',
    items,
    userId = null,
    idempotencyKey = null,
  },
  database = pool
) {
  if (idempotencyKey) {
    const [existingOrders] = await database.query(
      'SELECT id FROM orders WHERE user_id = ? AND idempotency_key = ?',
      [userId, idempotencyKey]
    );
    if (existingOrders[0]) {
      return findById(existingOrders[0].id, database);
    }
  }

  const connection = await database.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    let subtotal = 0;
    const lines = [];
    for (const { productId, quantity } of items) {
      const [rows] = await connection.query(
        `SELECT id, code, name, price, stock
         FROM products WHERE id = ? FOR UPDATE`,
        [productId]
      );
      const product = rows[0];
      if (!product) {
        throw new HttpError(400, `Sản phẩm #${productId} không tồn tại`);
      }
      if (Number(product.stock) < quantity) {
        throw new HttpError(
          409,
          `"${product.name}" chỉ còn ${product.stock} sản phẩm`
        );
      }
      const unitPrice = Number(product.price);
      subtotal += unitPrice * quantity;
      lines.push({ ...product, price: unitPrice, quantity });
    }

    const shippingFee = subtotal === 0 || subtotal >= 500000 ? 0 : 30000;
    const total = subtotal + shippingFee;
    const [orderResult] = await connection.query(
      `INSERT INTO orders
         (user_id, customer_name, phone, address, total, shipping_fee, note,
          idempotency_key)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        customerName,
        phone,
        address,
        total,
        shippingFee,
        note || null,
        idempotencyKey,
      ]
    );
    const orderId = orderResult.insertId;

    for (const line of lines) {
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, line.id, line.quantity, line.price]
      );
      const [stockResult] = await connection.query(
        `UPDATE products SET stock = stock - ?
         WHERE id = ? AND stock >= ?`,
        [line.quantity, line.id, line.quantity]
      );
      if (stockResult.affectedRows !== 1) {
        throw new HttpError(409, `Tồn kho sản phẩm "${line.name}" đã thay đổi`);
      }
    }

    const order = await findById(orderId, connection);
    await connection.commit();
    transactionStarted = false;
    return order;
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Order transaction rollback failed', {
          code: rollbackError.code,
        });
      }
    }
    if (idempotencyKey) {
      try {
        const [existingOrders] = await database.query(
          'SELECT id FROM orders WHERE user_id = ? AND idempotency_key = ?',
          [userId, idempotencyKey]
        );
        if (existingOrders[0]) {
          return findById(existingOrders[0].id, database);
        }
      } catch (lookupError) {
        console.error('Order idempotency lookup failed', {
          code: lookupError.code,
        });
      }
    }
    throw error;
  } finally {
    connection.release();
  }
}

export async function findById(id, executor = pool) {
  const [orders] = await executor.query(
    `SELECT o.id, o.user_id AS userId, o.customer_name AS customerName,
            u.email AS customerEmail, o.phone, o.address, o.total,
            o.shipping_fee AS shippingFee, o.status, o.note,
            o.created_at AS createdAt
     FROM orders o
     LEFT JOIN users u ON u.id = o.user_id
     WHERE o.id = ?`,
    [id]
  );
  const order = orders[0];
  if (!order) return undefined;
  const [items] = await executor.query(
    `SELECT oi.product_id AS productId, p.code, p.name,
            p.image_url AS imageUrl,
            oi.quantity, oi.unit_price AS unitPrice
     FROM order_items oi
     JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = ?`,
    [id]
  );
  return { ...order, items };
}

export async function findAllForAdmin(database = pool) {
  const [rows] = await database.query(
    `SELECT o.id, o.user_id AS userId, o.customer_name AS customerName,
            u.email AS customerEmail, o.total, o.status,
            o.created_at AS createdAt
     FROM orders o
     LEFT JOIN users u ON u.id = o.user_id
     ORDER BY o.id DESC`
  );
  return rows.map((row) => ({ ...row, total: Number(row.total) }));
}

export async function findByUser(userId, database = pool) {
  const [rows] = await database.query(
    `SELECT id, total, status, created_at AS createdAt
     FROM orders WHERE user_id = ? ORDER BY id DESC`,
    [userId]
  );
  return rows.map((row) => ({ ...row, total: Number(row.total) }));
}
