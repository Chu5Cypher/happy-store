import * as Discount from '../models/discount.model.js';
import { HttpError } from '../utils/HttpError.js';

export async function getActive(_req, res) {
  res.json(await Discount.findAll({ activeOnly: true }));
}

export async function getAllForAdmin(_req, res) {
  res.json(await Discount.findAll({ activeOnly: false }));
}

export async function create(req, res) {
  const discount = await Discount.create(req.valid.body, req.user?.id ?? null);
  res.status(201).json(discount);
}

export async function update(req, res) {
  const discount = await Discount.update(req.valid.params.id, req.valid.body);
  if (!discount) throw new HttpError(404, 'Không tìm thấy chương trình giảm giá');
  res.json(discount);
}

export async function toggleStatus(req, res) {
  const discount = await Discount.setActive(
    req.valid.params.id,
    req.valid.body.isActive
  );
  if (!discount) throw new HttpError(404, 'Không tìm thấy chương trình giảm giá');
  res.json(discount);
}

export async function remove(req, res) {
  const deleted = await Discount.remove(req.valid.params.id);
  if (!deleted) throw new HttpError(404, 'Không tìm thấy chương trình giảm giá');
  res.status(204).end();
}
