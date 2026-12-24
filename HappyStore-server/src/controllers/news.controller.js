import * as News from '../models/news.model.js';
import { HttpError } from '../utils/HttpError.js';

export async function getPublished(_req, res) {
  res.json(await News.findPublished());
}

export async function getAllForAdmin(_req, res) {
  res.json(await News.findAllForAdmin());
}

export async function create(req, res) {
  const article = await News.create(req.valid.body);
  res.status(201).json(article);
}

export async function update(req, res) {
  const article = await News.update(req.valid.params.id, req.valid.body);
  if (!article) throw new HttpError(404, 'Không tìm thấy bài viết');
  res.json(article);
}

export async function remove(req, res) {
  const deleted = await News.remove(req.valid.params.id);
  if (!deleted) throw new HttpError(404, 'Không tìm thấy bài viết');
  res.status(204).end();
}
