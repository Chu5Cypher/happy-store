import * as Order from '../models/order.model.js';
import * as OrderEmailDelivery from '../models/orderEmailDelivery.model.js';
import { orderReceiptEmail } from '../services/orderReceiptEmail.js';
import { HttpError } from '../utils/HttpError.js';

export function createOrderController({
  orderModel = Order,
  deliveryModel = OrderEmailDelivery,
  receiptEmail = orderReceiptEmail,
  logger = console,
} = {}) {
  return {
    async create(req, res) {
      const order = await orderModel.create({
        ...req.valid.body,
        userId: req.user.id,
      });

      let emailStatus = 'not_configured';
      if (receiptEmail.isConfigured()) {
        emailStatus = 'failed';
        let claimed = false;
        try {
          claimed = await deliveryModel.claim(order.id);
          if (claimed) {
            await receiptEmail.send(order, req.user.email);
            await deliveryModel.markSent(order.id);
            emailStatus = 'sent';
          } else {
            emailStatus = 'already_attempted';
          }
        } catch (error) {
          const errorCode =
            error && typeof error.code === 'string' ? error.code : undefined;
          if (claimed) {
            try {
              await deliveryModel.markFailed(order.id, errorCode);
            } catch (statusError) {
              logger.error('Could not update order receipt status', {
                orderId: order.id,
                code:
                  statusError && typeof statusError.code === 'string'
                    ? statusError.code
                    : undefined,
              });
            }
          }
          logger.error('Order receipt email failed', {
            orderId: order.id,
            code: errorCode,
          });
        }
      }

      res.status(201).json({ ...order, emailStatus });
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
