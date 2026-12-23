import nodemailer from 'nodemailer';
import {
  createSmtpTransportOptions,
  isSmtpConfigured,
} from './smtp.js';

export function createSupportEmail({
  env = process.env,
  createTransport = nodemailer.createTransport,
} = {}) {
  const isConfigured = () => isSmtpConfigured(env);

  async function send({ to, subject, text }) {
    if (!isConfigured() || !to) return 'not_configured';

    const transporter = createTransport(createSmtpTransportOptions(env));
    await transporter.sendMail({ from: env.SMTP_FROM, to, subject, text });
    return 'sent';
  }

  return {
    isConfigured,
    notifyAdmin(customer, message) {
      return send({
        to: env.SUPPORT_EMAIL || env.ADMIN_EMAIL,
        subject: `Tin nhắn hỗ trợ mới từ khách hàng #${customer.id}`,
        text: [
          `Khách hàng: ${customer.fullName}`,
          `Email: ${customer.email}`,
          message.topic ? `Chủ đề: ${message.topic}` : '',
          '',
          message.text,
        ]
          .filter(Boolean)
          .join('\n'),
      });
    },
    notifyCustomer(customer, message) {
      return send({
        to: customer.email,
        subject: 'HappyStore đã phản hồi tin nhắn hỗ trợ của bạn',
        text: [
          `Xin chào ${customer.fullName},`,
          '',
          'HappyStore đã trả lời:',
          message.text,
          '',
          'Đăng nhập HappyStore để xem toàn bộ lịch sử trò chuyện.',
        ].join('\n'),
      });
    },
  };
}

export const supportEmail = createSupportEmail();
