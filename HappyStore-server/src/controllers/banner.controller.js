import * as Banner from '../models/banner.model.js';
import { HttpError } from '../utils/HttpError.js';

export async function getAll(_req, res) {
  res.json(await Banner.findAll());
}

export async function getAllForAdmin(_req, res) {
  res.json(await Banner.findAllForAdmin());
}

export async function create(req, res) {
  const banner = await Banner.create(req.valid.body);
  res.status(201).json(banner);
}

export async function update(req, res) {
  const banner = await Banner.update(req.valid.params.id, req.valid.body);
  if (!banner) throw new HttpError(404, 'Không tìm thấy banner');
  res.json(banner);
}

export async function remove(req, res) {
  const deleted = await Banner.remove(req.valid.params.id);
  if (!deleted) throw new HttpError(404, 'Không tìm thấy banner');
  res.status(204).end();
}
