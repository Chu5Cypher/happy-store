import * as Order from '../models/order.model.js';
import { HttpError } from '../utils/HttpError.js';

export function createOrderController({ orderModel = Order } = {}) {
  return {
    async create(req, res) {
      const order = await orderModel.create({
        ...req.valid.body,
        userId: req.user.id,
      });
      res.status(201).json(order);
    },

    async getMine(req, res) {
      res.json(await orderModel.findByUser(req.user.id));
    },

    async getById(req, res) {
      const order = await orderModel.findById(req.valid.params.id);
      if (
        !order ||
        (Number(order.userId) !== Number(req.user.id) &&
          req.user.role !== 'admin')
      ) {
        throw new HttpError(404, 'Không tìm thấy đơn hàng');
      }
      res.json(order);
    },
  };
}

const orderController = createOrderController();

export const create = orderController.create;
export const getMine = orderController.getMine;
export const getById = orderController.getById;
