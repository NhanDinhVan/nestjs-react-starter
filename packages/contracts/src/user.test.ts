import { describe, expect, it } from 'vitest';

import { emailSchema, userSchema } from './user.js';

describe('emailSchema', () => {
  it('ignores capital letters and surrounding spaces', () => {
    expect(emailSchema.parse('  An@Example.COM ')).toBe('an@example.com');
  });

  it.each([
    '',
    'an',
    'an@',
    '@example.com',
    'an @example.com',
    'an@example.com\nBcc: b@example.com',
  ])('rejects %j', (email) => {
    expect(emailSchema.safeParse(email).success).toBe(false);
  });

  it('rejects an address longer than 254 characters', () => {
    const domain = `${'a'.repeat(60)}.`.repeat(4) + 'com';
    expect(emailSchema.safeParse(`an@${domain}`).success).toBe(true);
    expect(emailSchema.safeParse(`annabella@${domain}`).success).toBe(false);
  });
});

describe('userSchema', () => {
  it('drops fields that are not part of the contract', () => {
    const user = {
      id: '0b9f6c1e-6a0e-4c55-9a55-3f1f0f6f2b11',
      email: 'an@example.com',
      createdAt: '2026-12-31T09:00:00.000Z',
    };
    expect(userSchema.parse({ ...user, passwordHash: 'secret' })).toEqual(user);
  });
});
