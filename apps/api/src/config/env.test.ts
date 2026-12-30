import { describe, expect, it } from 'vitest';

import { envSchema } from './env.js';

describe('envSchema', () => {
  it('applies defaults when nothing is set', () => {
    expect(envSchema.parse({})).toEqual({ NODE_ENV: 'development', PORT: 3000 });
  });

  it('converts PORT to a number', () => {
    expect(envSchema.parse({ PORT: '4000' }).PORT).toBe(4000);
  });

  it.each(['abc', '', '0', '70000', '3000.5'])('rejects PORT=%j', (PORT) => {
    expect(envSchema.safeParse({ PORT }).success).toBe(false);
  });
});
