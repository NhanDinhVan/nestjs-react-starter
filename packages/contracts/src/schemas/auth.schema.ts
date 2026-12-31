import { z } from 'zod';

import { emailSchema } from './user.schema.js';

export const newPasswordSchema = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(128, 'Use at most 128 characters');

export const registerRequestSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordRequestSchema = z.object({
  email: emailSchema,
});

export const setPasswordRequestSchema = z.object({
  token: z.string().min(1),
  password: newPasswordSchema,
});

export const loginRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password'),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type ForgotPasswordRequest = z.infer<typeof forgotPasswordRequestSchema>;
export type SetPasswordRequest = z.infer<typeof setPasswordRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
