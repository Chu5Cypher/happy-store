import * as Category from '../models/category.model.js';

export async function getAll(_req, res) {
  res.json(await Category.findAll());
}
