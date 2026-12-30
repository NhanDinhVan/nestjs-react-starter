import { describe, expect, it } from 'vitest';

import { loginSchema, newPasswordSchema } from './auth.js';

describe('newPasswordSchema', () => {
  it.each([
    [11, false],
    [12, true],
    [128, true],
    [129, false],
  ])('with %i characters: accepted is %s', (length, accepted) => {
    expect(newPasswordSchema.safeParse('a'.repeat(length)).success).toBe(accepted);
  });

  it('accepts a sentence and keeps it exactly as typed', () => {
    const password = ' mèo của An thích ngủ ';
    expect(newPasswordSchema.parse(password)).toBe(password);
  });
});

describe('loginSchema', () => {
  it('accepts a password that breaks the rules for new ones', () => {
    expect(loginSchema.safeParse({ email: 'an@example.com', password: 'short' }).success).toBe(
      true,
    );
  });

  it('rejects an empty password', () => {
    expect(loginSchema.safeParse({ email: 'an@example.com', password: '' }).success).toBe(false);
  });
});
