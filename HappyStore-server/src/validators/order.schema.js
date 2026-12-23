import { z } from 'zod';

const orderItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  quantity: z.coerce
    .number()
    .int()
    .min(1, 'Số lượng tối thiểu là 1')
    .max(99, 'Số lượng tối đa là 99'),
});

export const orderSchema = z
  .object({
    idempotencyKey: z.uuid().optional(),
    customerName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
    phone: z
      .string()
      .trim()
      .regex(/^0\d{9}$/, 'Số điện thoại gồm 10 số, bắt đầu bằng 0'),
    address: z.string().trim().min(5, 'Địa chỉ quá ngắn').max(255),
    note: z.string().trim().max(500).optional().default(''),
    items: z.array(orderItemSchema).min(1, 'Giỏ hàng đang trống').max(50),
  })
  .superRefine((order, context) => {
    const seen = new Set();
    order.items.forEach((item, index) => {
      if (seen.has(item.productId)) {
        context.addIssue({
          code: 'custom',
          path: ['items', index, 'productId'],
          message: 'Mỗi sản phẩm chỉ được xuất hiện một lần trong đơn hàng',
        });
      }
      seen.add(item.productId);
    });
  });
