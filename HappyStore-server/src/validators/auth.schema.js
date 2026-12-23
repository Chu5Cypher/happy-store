import { z } from 'zod';

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Email không hợp lệ'));

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .regex(/^0\d{9}$/, 'Số điện thoại gồm 10 số, bắt đầu bằng 0'),
  address: z.string().trim().max(255).optional().default(''),
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .max(128, 'Mật khẩu quá dài')
    .regex(/[A-Za-z]/, 'Mật khẩu phải có chữ')
    .regex(/\d/, 'Mật khẩu phải có số'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Nhập mật khẩu').max(128),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(1).max(8192),
});
