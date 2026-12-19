import { z } from 'zod';

const ageGroupSchema = z.enum(['1-3', '3-6', '6-12', '12+']);

export const productSchema = z.object({
  code: z.string().trim().min(2, 'Mã sản phẩm tối thiểu 2 ký tự').max(30),
  name: z.string().trim().min(2, 'Tên sản phẩm tối thiểu 2 ký tự').max(200),
  categoryCode: z
    .string()
    .trim()
    .min(1, 'Vui lòng chọn danh mục')
    .max(20)
    .transform((value) => value.toUpperCase()),
  price: z.coerce.number().int('Giá phải là số nguyên').min(0, 'Giá không được âm'),
  stock: z.coerce
    .number()
    .int('Tồn kho phải là số nguyên')
    .min(0, 'Tồn kho không được âm')
    .default(0),
  brand: z.string().trim().max(100).optional().default(''),
  originalPrice: z.coerce.number().int().min(0).optional().nullable(),
  discountPercent: z.coerce.number().int().min(0).max(100).optional().nullable(),
  promoTag: z.string().trim().max(150).optional().default(''),
  description: z.string().trim().max(10000).optional().default(''),
  isNew: z.boolean().optional().default(false),
  isHot: z.boolean().optional().default(false),
  ageGroup: ageGroupSchema.optional().nullable(),
  minAge: z.coerce.number().int().min(0).max(255).optional().nullable(),
  maxAge: z.coerce.number().int().min(0).max(255).optional().nullable(),
  images: z.array(z.string().trim().max(500)).max(20).optional().default([]),
});

export const productQuerySchema = z
  .object({
    keyword: z.string().trim().max(200).optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    categoryCode: z.string().trim().max(20).transform((v) => v.toUpperCase()).optional(),
    ageGroup: ageGroupSchema.optional(),
    priceMin: z.coerce.number().int().min(0).optional(),
    priceMax: z.coerce.number().int().min(0).optional(),
    inStock: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
    page: z.coerce.number().int().min(1, 'Trang phải từ 1 trở lên').default(1),
    limit: z.coerce.number().int().min(1).max(50).default(50),
  })
  .refine(
    (query) =>
      query.priceMin == null ||
      query.priceMax == null ||
      query.priceMin <= query.priceMax,
    {
      path: ['priceMax'],
      message: 'Giá tối đa phải lớn hơn hoặc bằng giá tối thiểu',
    }
  );

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id phải là số nguyên dương'),
});
