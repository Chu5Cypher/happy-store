import { generateId, products } from '../data/products.js';

function isValidProduct(product) {
  return (
    typeof product.code === 'string' &&
    product.code.trim().length > 0 &&
    typeof product.name === 'string' &&
    product.name.trim().length >= 2 &&
    typeof product.categoryCode === 'string' &&
    product.categoryCode.trim().length > 0 &&
    Number.isSafeInteger(product.price) &&
    product.price >= 0 &&
    Number.isSafeInteger(product.stock) &&
    product.stock >= 0
  );
}

function normalizeProduct(product, id) {
  return {
    id,
    code: product.code.trim().toUpperCase(),
    name: product.name.trim(),
    brand: product.brand?.trim() || null,
    categoryCode: product.categoryCode.trim().toUpperCase(),
    price: product.price,
    originalPrice: product.originalPrice ?? null,
    discountPercent: product.discountPercent ?? null,
    promoTag: product.promoTag?.trim() || null,
    isNew: Boolean(product.isNew),
    isHot: Boolean(product.isHot),
    ageGroup: product.ageGroup ?? null,
    minAge: product.minAge ?? null,
    maxAge: product.maxAge ?? null,
    stock: product.stock,
    images: Array.isArray(product.images) ? product.images : [],
    description: product.description?.trim() || '',
  };
}

function findIndex(req, res) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ message: 'id phải là số nguyên dương' });
    return -1;
  }
  const index = products.findIndex((product) => product.id === id);
  if (index < 0) {
    res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
  }
  return index;
}

export function getAll(req, res) {
  const keyword = String(req.query.keyword ?? '').trim().toLocaleLowerCase();
  const categoryCode = String(req.query.categoryCode ?? '').trim().toUpperCase();
  const result = products.filter(
    (product) =>
      (!keyword || product.name.toLocaleLowerCase().includes(keyword)) &&
      (!categoryCode || product.categoryCode === categoryCode)
  );
  res.json(result);
}

export function getById(req, res) {
  const index = findIndex(req, res);
  if (index < 0) return;
  res.json(products[index]);
}

export function create(req, res) {
  if (!isValidProduct(req.body)) {
    res.status(400).json({ message: 'Dữ liệu sản phẩm không hợp lệ' });
    return;
  }
  const product = normalizeProduct(req.body, generateId());
  products.push(product);
  res.status(201).json(product);
}

export function update(req, res) {
  const index = findIndex(req, res);
  if (index < 0) return;
  const updated = { ...products[index], ...req.body };
  if (!isValidProduct(updated)) {
    res.status(400).json({ message: 'Dữ liệu sản phẩm không hợp lệ' });
    return;
  }
  products[index] = normalizeProduct(updated, products[index].id);
  res.json(products[index]);
}

export function remove(req, res) {
  const index = findIndex(req, res);
  if (index < 0) return;
  products.splice(index, 1);
  res.status(204).end();
}
