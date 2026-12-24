import { z } from 'zod';

export const newsSchema = z.object({
  title: z.string().trim().min(2).max(255),
  category: z.string().trim().min(1).max(100),
  summary: z.string().trim().min(1).max(500),
  content: z.string().trim().min(1).max(20000),
  coverImage: z.preprocess(
    (value) => (value === '' || value === undefined ? null : value),
    z
      .string()
      .trim()
      .max(500)
      .nullable()
      .refine(
        (value) =>
          value === null ||
          (value.startsWith('/images/') &&
            !value.split('/').includes('..') &&
            !value.includes('\\')),
        'Ảnh bìa phải nằm trong /images/'
      )
  ),
  published: z.boolean(),
});

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});
