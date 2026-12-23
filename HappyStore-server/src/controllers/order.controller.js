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
            ...(errorCode === 'EAUTH'
              ? {
                  hint:
                    'Gmail SMTP rejected authentication; use a valid Google App Password with 2-Step Verification.',
                }
              : {}),
          });
          if (errorCode === 'EAUTH') emailStatus = 'auth_failed';
        }
      }

      res.status(201).json({ ...order, emailStatus });
    },

    async getMine(req, res) {
      res.json(await orderModel.findByUser(req.user.id));
    },

    async getAllForAdmin(_req, res) {
      res.json(await orderModel.findAllForAdmin());
    },

    async resendReceipt(req, res) {
      const order = await orderModel.findById(req.valid.params.id);
      if (!order) throw new HttpError(404, 'Không tìm thấy đơn hàng');
      if (!order.customerEmail) {
        throw new HttpError(409, 'Đơn hàng chưa có email khách hàng để gửi hóa đơn');
      }
      if (!receiptEmail.isConfigured()) {
        throw new HttpError(
          503,
          'Email chưa được cấu hình. Kiểm tra SMTP_HOST, SMTP_USER, SMTP_PASSWORD và SMTP_FROM trong .env.'
        );
      }

      let claimed = false;
      try {
        claimed = await deliveryModel.claimRetry(req.valid.params.id);
        if (!claimed) {
          throw new HttpError(
            409,
            'Hóa đơn của đơn hàng này đang được gửi. Vui lòng thử lại sau.'
          );
        }

        await receiptEmail.send(order, order.customerEmail);
        await deliveryModel.markSent(req.valid.params.id);
        res.json({
          emailStatus: 'sent',
          recipientEmail: order.customerEmail,
        });
      } catch (error) {
        if (error.status) throw error;

        const errorCode =
          error && typeof error.code === 'string' ? error.code : undefined;
        if (claimed) {
          try {
            await deliveryModel.markFailed(req.valid.params.id, errorCode);
          } catch (statusError) {
            logger.error('Could not update order receipt status', {
              orderId: req.valid.params.id,
              code:
                statusError && typeof statusError.code === 'string'
                  ? statusError.code
                  : undefined,
            });
          }
        }
        logger.error('Order receipt resend failed', {
          orderId: req.valid.params.id,
          code: errorCode,
        });
        if (errorCode === 'EAUTH') {
          throw new HttpError(
            502,
            'Gmail không xác thực được SMTP. Hãy bật xác minh 2 bước, tạo Google App Password mới và nhập vào SMTP_PASSWORD (không dùng mật khẩu đăng nhập Gmail).'
          );
        }
        throw new HttpError(
          502,
          'Không gửi được hóa đơn. Kiểm tra cấu hình SMTP rồi thử lại.'
        );
      }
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
export const getAllForAdmin = orderController.getAllForAdmin;
export const resendReceipt = orderController.resendReceipt;
export const getById = orderController.getById;
