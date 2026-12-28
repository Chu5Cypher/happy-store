import pool from '../config/db.js';
import { HttpError } from '../utils/HttpError.js';

const SELECT_DISCOUNT = `
  SELECT d.id,
         d.product_id AS productId,
         p.code AS productCode,
         p.name AS productName,
         d.name,
         d.discount_type AS discountType,
         d.discount_value AS discountValue,
         d.discount_percent AS discountPercent,
         d.original_price AS originalPrice,
         d.sale_price AS salePrice,
         d.promo_tag AS promoTag,
         d.starts_at AS startsAt,
         d.ends_at AS endsAt,
         d.is_active AS isActive,
         d.note,
         d.created_by AS createdBy,
         u.full_name AS createdByName,
         d.created_at AS createdAt,
         d.updated_at AS updatedAt
  FROM discounts d
  JOIN products p ON p.id = d.product_id
  LEFT JOIN users u ON u.id = d.created_by`;

function toSqlDateTime(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function computeDiscountPrices(basePrice, discountType, discountValue) {
  const originalPrice = Math.max(0, Math.round(Number(basePrice)));
  if (originalPrice <= 0) {
    throw new HttpError(400, 'Giá gốc sản phẩm phải lớn hơn 0');
  }

  let salePrice;
  let discountPercent;

  if (discountType === 'percent') {
    if (discountValue < 1 || discountValue > 99) {
      throw new HttpError(400, 'Phần trăm giảm giá phải từ 1% đến 99%');
    }
    discountPercent = Math.round(discountValue);
    salePrice = Math.max(0, Math.round((originalPrice * (100 - discountPercent)) / 100));
  } else {
    if (discountValue >= originalPrice) {
      throw new HttpError(400, 'Số tiền giảm phải nhỏ hơn giá gốc sản phẩm');
    }
    salePrice = originalPrice - Math.round(discountValue);
    discountPercent = Math.round(((originalPrice - salePrice) / originalPrice) * 100);
  }

  return { originalPrice, salePrice, discountPercent };
}

function mapDiscount(row) {
  return {
    id: row.id,
    productId: row.productId,
    productCode: row.productCode,
    productName: row.productName,
    name: row.name ?? '',
    discountType: row.discountType,
    discountValue: Number(row.discountValue),
    discountPercent: Number(row.discountPercent),
    originalPrice: Number(row.originalPrice),
    salePrice: Number(row.salePrice),
    promoTag: row.promoTag ?? '',
    startsAt: row.startsAt ? new Date(row.startsAt).toISOString() : null,
    endsAt: row.endsAt ? new Date(row.endsAt).toISOString() : null,
    isActive: Boolean(row.isActive),
    note: row.note ?? '',
    createdBy: row.createdBy ?? null,
    createdByName: row.createdByName ?? null,
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
  };
}

async function getProductForDiscount(productId, executor) {
  const [rows] = await executor.query(
    `SELECT id, price, original_price AS originalPrice
     FROM products
     WHERE id = ?
     FOR UPDATE`,
    [productId]
  );
  if (!rows[0]) throw new HttpError(404, 'Không tìm thấy sản phẩm');
  const price = Number(rows[0].price);
  const original = rows[0].originalPrice == null ? null : Number(rows[0].originalPrice);
  const basePrice = original && original > price ? original : price;
  return { id: rows[0].id, basePrice };
}

async function syncProductActiveDiscount(
  connection,
  productId,
  { salePrice, originalPrice, discountPercent, promoTag }
) {
  await connection.query(
    `UPDATE products
     SET price = ?, original_price = ?, discount_percent = ?, promo_tag = ?
     WHERE id = ?`,
    [salePrice, originalPrice, discountPercent, promoTag || null, productId]
  );
}

async function restoreProductOriginalPrice(connection, productId, fallbackBasePrice) {
  await connection.query(
    `UPDATE products
     SET price = COALESCE(NULLIF(original_price, 0), ?),
         original_price = NULL,
         discount_percent = NULL,
         promo_tag = NULL
     WHERE id = ?`,
    [fallbackBasePrice, productId]
  );
}

export async function findAll({ activeOnly = false } = {}) {
  const where = activeOnly
    ? `WHERE d.is_active = TRUE
       AND (d.starts_at IS NULL OR d.starts_at <= NOW())
       AND (d.ends_at IS NULL OR d.ends_at >= NOW())`
    : '';
  const [rows] = await pool.query(
    `${SELECT_DISCOUNT} ${where} ORDER BY d.is_active DESC, d.updated_at DESC, d.id DESC`
  );
  return rows.map(mapDiscount);
}

export async function findById(id, executor = pool) {
  const [rows] = await executor.query(`${SELECT_DISCOUNT} WHERE d.id = ?`, [id]);
  return rows[0] ? mapDiscount(rows[0]) : null;
}

export async function create(data, userId = null) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const product = await getProductForDiscount(data.productId, connection);
    const { originalPrice, salePrice, discountPercent } = computeDiscountPrices(
      product.basePrice,
      data.discountType,
      data.discountValue
    );

    if (data.isActive) {
      await connection.query(
        'UPDATE discounts SET is_active = FALSE WHERE product_id = ? AND is_active = TRUE',
        [data.productId]
      );
    }

    const [result] = await connection.query(
      `INSERT INTO discounts (
         product_id, name, discount_type, discount_value, discount_percent,
         original_price, sale_price, promo_tag, starts_at, ends_at,
         is_active, note, created_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.productId,
        data.name ?? null,
        data.discountType,
        data.discountValue,
        discountPercent,
        originalPrice,
        salePrice,
        data.promoTag ?? null,
        toSqlDateTime(data.startsAt),
        toSqlDateTime(data.endsAt),
        Boolean(data.isActive),
        data.note ?? null,
        userId ?? null,
      ]
    );

    if (data.isActive) {
      await syncProductActiveDiscount(connection, data.productId, {
        salePrice,
        originalPrice,
        discountPercent,
        promoTag: data.promoTag,
      });
    }

    const created = await findById(result.insertId, connection);
    await connection.commit();
    return created;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function update(id, data) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [existingRows] = await connection.query(
      `SELECT id, product_id AS productId, original_price AS originalPrice, is_active AS isActive
       FROM discounts WHERE id = ? FOR UPDATE`,
      [id]
    );
    const existing = existingRows[0];
    if (!existing) {
      await connection.rollback();
      return null;
    }

    const product = await getProductForDiscount(data.productId, connection);
    const basePrice =
      Number(existing.productId) === Number(data.productId) &&
      Number(existing.originalPrice) > 0
        ? Math.max(Number(existing.originalPrice), product.basePrice)
        : product.basePrice;

    const { originalPrice, salePrice, discountPercent } = computeDiscountPrices(
      basePrice,
      data.discountType,
      data.discountValue
    );

    if (data.isActive) {
      await connection.query(
        'UPDATE discounts SET is_active = FALSE WHERE product_id = ? AND is_active = TRUE AND id <> ?',
        [data.productId, id]
      );
    }

    await connection.query(
      `UPDATE discounts
       SET product_id = ?, name = ?, discount_type = ?, discount_value = ?,
           discount_percent = ?, original_price = ?, sale_price = ?,
           promo_tag = ?, starts_at = ?, ends_at = ?, is_active = ?, note = ?
       WHERE id = ?`,
      [
        data.productId,
        data.name ?? null,
        data.discountType,
        data.discountValue,
        discountPercent,
        originalPrice,
        salePrice,
        data.promoTag ?? null,
        toSqlDateTime(data.startsAt),
        toSqlDateTime(data.endsAt),
        Boolean(data.isActive),
        data.note ?? null,
        id,
      ]
    );

    if (existing.isActive && Number(existing.productId) !== Number(data.productId)) {
      await restoreProductOriginalPrice(
        connection,
        existing.productId,
        Number(existing.originalPrice)
      );
    }

    if (data.isActive) {
      await syncProductActiveDiscount(connection, data.productId, {
        salePrice,
        originalPrice,
        discountPercent,
        promoTag: data.promoTag,
      });
    } else if (existing.isActive) {
      await restoreProductOriginalPrice(connection, data.productId, basePrice);
    }

    const updated = await findById(id, connection);
    await connection.commit();
    return updated;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function setActive(id, isActive) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT id, product_id AS productId, original_price AS originalPrice,
              sale_price AS salePrice, discount_percent AS discountPercent,
              promo_tag AS promoTag
       FROM discounts WHERE id = ? FOR UPDATE`,
      [id]
    );
    const row = rows[0];
    if (!row) {
      await connection.rollback();
      return null;
    }

    if (isActive) {
      await connection.query(
        'UPDATE discounts SET is_active = FALSE WHERE product_id = ? AND is_active = TRUE AND id <> ?',
        [row.productId, id]
      );
      await connection.query('UPDATE discounts SET is_active = TRUE WHERE id = ?', [id]);
      await syncProductActiveDiscount(connection, row.productId, {
        salePrice: Number(row.salePrice),
        originalPrice: Number(row.originalPrice),
        discountPercent: Number(row.discountPercent),
        promoTag: row.promoTag,
      });
    } else {
      await connection.query('UPDATE discounts SET is_active = FALSE WHERE id = ?', [id]);
      await restoreProductOriginalPrice(
        connection,
        row.productId,
        Number(row.originalPrice)
      );
    }

    const updated = await findById(id, connection);
    await connection.commit();
    return updated;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function remove(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT id, product_id AS productId, original_price AS originalPrice, is_active AS isActive
       FROM discounts WHERE id = ? FOR UPDATE`,
      [id]
    );
    const row = rows[0];
    if (!row) {
      await connection.rollback();
      return false;
    }

    await connection.query('DELETE FROM discounts WHERE id = ?', [id]);
    if (row.isActive) {
      await restoreProductOriginalPrice(
        connection,
        row.productId,
        Number(row.originalPrice)
      );
    }

    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
