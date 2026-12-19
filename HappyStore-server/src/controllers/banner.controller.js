import * as Banner from '../models/banner.model.js';

export async function getAll(_req, res) {
  res.json(await Banner.findAll());
}
