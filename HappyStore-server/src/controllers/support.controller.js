import * as Support from '../models/support.model.js';
import { supportEmail } from '../services/supportEmail.js';
import { HttpError } from '../utils/HttpError.js';

async function notify(sendNotification, recipient, message) {
  try {
    return await sendNotification(recipient, message);
  } catch (error) {
    console.error('Support email notification failed', {
      code: error?.code,
    });
    return 'failed';
  }
}

export function createSupportController({
  supportModel = Support,
  email = supportEmail,
} = {}) {
  return {
    async getCustomerMessages(req, res) {
      res.json(await supportModel.findMessagesByUser(req.user.id));
    },

    async createCustomerMessage(req, res) {
      const { text, topic } = req.valid.body;
      const message = await supportModel.createMessage({
        userId: req.user.id,
        senderRole: 'customer',
        topic,
        text,
      });
      const emailNotification = await notify(
        email.notifyAdmin,
        req.user,
        message
      );
      res.status(201).json({ message, emailNotification });
    },

    async getConversations(_req, res) {
      res.json(await supportModel.findConversations());
    },

    async getAdminMessages(req, res) {
      const customer = await supportModel.findCustomer(
        req.valid.params.userId
      );
      if (!customer) throw new HttpError(404, 'Không tìm thấy khách hàng');
      res.json(await supportModel.findMessagesByUser(customer.id));
    },

    async createAdminMessage(req, res) {
      const { userId } = req.valid.params;
      const customer = await supportModel.findCustomer(userId);
      if (!customer) throw new HttpError(404, 'Không tìm thấy khách hàng');

      const message = await supportModel.createMessage({
        userId,
        senderRole: 'admin',
        text: req.valid.body.text,
      });
      const emailNotification = await notify(
        email.notifyCustomer,
        customer,
        message
      );
      res.status(201).json({ message, emailNotification });
    },
  };
}

const supportController = createSupportController();

export const getCustomerMessages = supportController.getCustomerMessages;
export const createCustomerMessage = supportController.createCustomerMessage;
export const getConversations = supportController.getConversations;
export const getAdminMessages = supportController.getAdminMessages;
export const createAdminMessage = supportController.createAdminMessage;
