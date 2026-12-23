import { z } from 'zod';

export const supportMessageSchema = z.object({
  text: z.string().trim().min(1, 'Tin nhắn không được để trống').max(4000),
  topic: z
    .string()
    .trim()
    .max(100)
    .nullable()
    .optional()
    .transform((value) => value || null),
});

export const supportUserParamSchema = z.object({
  userId: z.coerce.number().int().positive(),
});
