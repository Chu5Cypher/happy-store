import { z } from 'zod';

export const productIdParamSchema = z.object({
  productId: z.coerce.number().int().positive(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(150).optional().default(''),
  comment: z.string().trim().min(3).max(4000),
});

export const approvalSchema = z.object({
  approved: z.boolean(),
});
