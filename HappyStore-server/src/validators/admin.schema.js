import { z } from 'zod';

export const adminProvisionSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('ADMIN_EMAIL không hợp lệ')),
  password: z
    .string()
    .min(8, 'ADMIN_PASSWORD tối thiểu 8 ký tự')
    .max(128, 'ADMIN_PASSWORD quá dài')
    .regex(/[A-Za-z]/, 'ADMIN_PASSWORD phải có chữ')
    .regex(/\d/, 'ADMIN_PASSWORD phải có số'),
  fullName: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .default('Quản trị viên HappyStore'),
});
