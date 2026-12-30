import { describe, expect, it } from 'vitest';

import { envSchema } from './env.js';

const DATABASE_URL = 'postgresql://app:app@localhost:5432/app_dev';

describe('envSchema', () => {
  it('applies defaults to optional values', () => {
    expect(envSchema.parse({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      DATABASE_URL,
    });
  });

  it('converts PORT to a number', () => {
    expect(envSchema.parse({ DATABASE_URL, PORT: '4000' }).PORT).toBe(4000);
  });

  it.each(['abc', '', '0', '70000', '3000.5'])('rejects PORT=%j', (PORT) => {
    expect(envSchema.safeParse({ DATABASE_URL, PORT }).success).toBe(false);
  });

  it.each([undefined, '', 'localhost', 'mysql://localhost/app'])(
    'rejects DATABASE_URL=%j',
    (value) => {
      expect(envSchema.safeParse({ DATABASE_URL: value }).success).toBe(false);
    },
  );
});
