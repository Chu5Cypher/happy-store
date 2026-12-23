import * as Brand from '../models/brand.model.js';

export async function getAll(_req, res) {
  res.json(await Brand.findAll());
}

export async function getAllForAdmin(_req, res) {
  res.json(await Brand.findAllForAdmin());
}
