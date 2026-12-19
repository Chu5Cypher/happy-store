import { z } from 'zod';

const optionalText = (maxLength) =>
  z
    .string()
    .trim()
    .max(maxLength)
    .nullable()
    .optional()
    .transform((value) => value || null);

export const bannerSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug chỉ gồm chữ thường, số và dấu gạch ngang'),
  badge: z.string().trim().min(1).max(100),
  title: z.string().trim().min(1).max(255),
  subtitle: z.string().trim().min(1).max(5000),
  imageUrl: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine(
      (value) => value.startsWith('/images/') || /^https:\/\//i.test(value),
      'Ảnh phải nằm trong /images/ hoặc dùng địa chỉ HTTPS'
    ),
  ctaLabel: z.string().trim().min(1).max(100),
  targetProductId: z.preprocess(
    (value) => (value === '' || value === undefined ? null : value),
    z.coerce.number().int().positive().nullable()
  ),
  secondaryCtaLabel: optionalText(100),
  highlightNote: optionalText(255),
  sortOrder: z.coerce.number().int().min(0).max(65535),
  isActive: z.boolean(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive('id phải là số nguyên dương'),
});
