import { z } from 'zod';

const optionalText = (maxLength) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .nullable()
    .optional()
    .transform((value) => (value ? value : null));

const optionalDateTime = z.preprocess(
  (value) => (value === '' || value === undefined ? null : value),
  z
    .string()
    .trim()
    .refine(
      (value) => !Number.isNaN(Date.parse(value)),
      'Thời gian không hợp lệ'
    )
    .nullable()
);

export const discountSchema = z
  .object({
    productId: z.coerce.number().int().positive('Vui lòng chọn sản phẩm'),
    name: optionalText(150),
    discountType: z.enum(['percent', 'fixed']).default('percent'),
    discountValue: z.coerce
      .number()
      .int('Giá trị giảm phải là số nguyên')
      .min(1, 'Giá trị giảm phải lớn hơn 0'),
    promoTag: optionalText(150),
    startsAt: optionalDateTime.optional(),
    endsAt: optionalDateTime.optional(),
    isActive: z.boolean().default(true),
    note: optionalText(255),
  })
  .superRefine((data, ctx) => {
    if (data.discountType === 'percent' && data.discountValue > 99) {
      ctx.addIssue({
        code: 'custom',
        path: ['discountValue'],
        message: 'Phần trăm giảm giá phải từ 1% đến 99%',
      });
    }
    if (data.startsAt && data.endsAt) {
      if (Date.parse(data.endsAt) <= Date.parse(data.startsAt)) {
        ctx.addIssue({
          code: 'custom',
          path: ['endsAt'],
          message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
        });
      }
    }
  });

export const discountStatusSchema = z.object({
  isActive: z.boolean(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id phải là số nguyên dương'),
});
