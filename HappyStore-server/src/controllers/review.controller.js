import * as Review from '../models/review.model.js';
import { HttpError } from '../utils/HttpError.js';

export async function getApprovedForProduct(req, res) {
  res.json(await Review.findApprovedByProductId(req.valid.params.productId));
}

export async function getAllForAdmin(_req, res) {
  res.json(await Review.findAllForAdmin());
}

export async function create(req, res) {
  const review = await Review.create({
    ...req.valid.body,
    productId: req.valid.params.productId,
    userId: req.user.id,
    authorName: req.user.fullName,
  });
  res.status(201).json(review);
}

export async function setApproval(req, res) {
  const review = await Review.setApproval(
    req.valid.params.id,
    req.valid.body.approved
  );
  if (!review) throw new HttpError(404, 'Không tìm thấy đánh giá');
  res.json(review);
}

export async function remove(req, res) {
  const deleted = await Review.remove(req.valid.params.id);
  if (!deleted) throw new HttpError(404, 'Không tìm thấy đánh giá');
  res.status(204).end();
}
