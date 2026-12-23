import nodemailer from 'nodemailer';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

function getImageUrl(imagePath, publicAppUrl) {
  if (!imagePath || !publicAppUrl) return null;
  try {
    const url = new URL(imagePath, publicAppUrl);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function formatVnd(amount) {
  return `${Math.round(Number(amount) || 0).toLocaleString('vi-VN')}đ`;
}

function createReceiptContent(order, publicAppUrl) {
  const rows = order.items
    .map((item) => {
      const imageUrl = getImageUrl(item.imageUrl, publicAppUrl);
      const image = imageUrl
        ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.name)}" width="72" style="display:block;width:72px;height:72px;object-fit:contain">`
        : '';
      return `<tr>
        <td style="padding:12px;border-bottom:1px solid #e2e8f0">${image}</td>
        <td style="padding:12px;border-bottom:1px solid #e2e8f0">${escapeHtml(item.name)}<br><small>${escapeHtml(item.code)}</small></td>
        <td style="padding:12px;text-align:center;border-bottom:1px solid #e2e8f0">${Number(item.quantity)}</td>
        <td style="padding:12px;text-align:right;border-bottom:1px solid #e2e8f0">${formatVnd(item.unitPrice)}</td>
        <td style="padding:12px;text-align:right;border-bottom:1px solid #e2e8f0">${formatVnd(Number(item.unitPrice) * Number(item.quantity))}</td>
      </tr>`;
    })
    .join('');
  const textItems = order.items
    .map(
      (item) =>
        `- ${item.name} (${item.code}) x ${item.quantity}: ${formatVnd(Number(item.unitPrice) * Number(item.quantity))}`
    )
    .join('\n');

  return {
    subject: `Hóa đơn HappyStore #${order.id}`,
    text: [
      `Cảm ơn ${order.customerName} đã đặt hàng tại HappyStore.`,
      `Mã đơn: #${order.id}`,
      `Ngày đặt: ${order.createdAt}`,
      `Người nhận: ${order.customerName}`,
      `Số điện thoại: ${order.phone}`,
      `Địa chỉ: ${order.address}`,
      '',
      'Sản phẩm:',
      textItems,
      `Phí giao hàng: ${formatVnd(order.shippingFee)}`,
      `Tổng thanh toán: ${formatVnd(order.total)}`,
    ].join('\n'),
    html: `<div style="font-family:Arial,sans-serif;color:#0f172a;max-width:760px;margin:auto">
      <h1>Hóa đơn HappyStore</h1>
      <p>Cảm ơn ${escapeHtml(order.customerName)} đã đặt hàng.</p>
      <p><strong>Mã đơn:</strong> #${escapeHtml(order.id)}<br>
      <strong>Ngày đặt:</strong> ${escapeHtml(order.createdAt)}</p>
      <p><strong>Người nhận:</strong> ${escapeHtml(order.customerName)}<br>
      <strong>Điện thoại:</strong> ${escapeHtml(order.phone)}<br>
      <strong>Địa chỉ:</strong> ${escapeHtml(order.address)}</p>
      <table style="width:100%;border-collapse:collapse">
        <thead><tr>
          <th style="text-align:left;padding:12px">Ảnh</th>
          <th style="text-align:left;padding:12px">Sản phẩm</th>
          <th style="text-align:center;padding:12px">SL</th>
          <th style="text-align:right;padding:12px">Đơn giá</th>
          <th style="text-align:right;padding:12px">Thành tiền</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p style="text-align:right">Phí giao hàng: ${formatVnd(order.shippingFee)}<br>
      <strong>Tổng thanh toán: ${formatVnd(order.total)}</strong></p>
    </div>`,
  };
}

export function createOrderReceiptEmail({
  env = process.env,
  createTransport = nodemailer.createTransport,
} = {}) {
  const isConfigured = () =>
    Boolean(
      env.SMTP_HOST &&
        env.SMTP_PORT &&
        env.SMTP_USER &&
        env.SMTP_PASSWORD &&
        env.SMTP_FROM
    );

  return {
    isConfigured,
    async send(order, recipientEmail) {
      if (!isConfigured()) {
        throw new Error('SMTP is not configured');
      }

      const transporter = createTransport({
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT),
        secure: env.SMTP_SECURE === 'true',
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
      });
      const content = createReceiptContent(
        order,
        env.PUBLIC_APP_URL || env.CLIENT_URL
      );
      await transporter.sendMail({
        from: env.SMTP_FROM,
        to: recipientEmail,
        ...content,
      });
    },
  };
}

export const orderReceiptEmail = createOrderReceiptEmail();
