import { z } from 'zod';

import { emailSchema } from './user.js';

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** Rules for a new password. Length only: required character types lead to predictable passwords. */
export const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

export const registerSchema = z.object({
  email: emailSchema,
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const setPasswordSchema = z.object({
  /** From the link in the email. A malformed one is reported as INVALID_LINK, not as invalid input. */
  token: z.string().min(1),
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  /** Not checked against the rules above, so older passwords keep working if the rules change. */
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
