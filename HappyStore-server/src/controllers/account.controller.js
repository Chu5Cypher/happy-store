import * as Account from '../models/account.model.js';

export async function getMyCart(req, res) {
  res.json(await Account.getCart(req.user.id));
}

export async function updateMyCart(req, res) {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  res.json(await Account.setCart(req.user.id, items));
}

export async function getMyWishlist(_req, res) {
  res.json(await Account.getWishlist(req.user.id));
}

export async function updateMyWishlist(req, res) {
  const productIds = Array.isArray(req.body.productIds) ? req.body.productIds : [];
  res.json(await Account.setWishlist(req.user.id, productIds));
}