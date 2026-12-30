import type { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, type Repository } from 'typeorm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { User } from '../src/modules/users/user.entity.js';
import { createTestApp } from './create-test-app.js';

describe('User entity (database)', () => {
  let app: INestApplication;
  let users: Repository<User>;

  beforeAll(async () => {
    app = await createTestApp();
    users = app.get(getRepositoryToken(User));
  });

  beforeEach(async () => {
    await users.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('saves and reads a user', async () => {
    const { id } = await users.save({ email: 'ada@example.com' });

    const user = await users.findOneByOrFail({ id });

    expect(user.email).toBe('ada@example.com');
    expect(user.createdAt).toBeInstanceOf(Date);
  });

  it('rejects a duplicate email', async () => {
    await users.insert({ email: 'ada@example.com' });

    // 23505 is PostgreSQL's unique_violation.
    await expect(users.insert({ email: 'ada@example.com' })).rejects.toMatchObject({
      driverError: { code: '23505' },
    });
  });

  it('has migrations that match the entities', async () => {
    const pending = await app.get(DataSource).driver.createSchemaBuilder().log();

    expect(pending.upQueries.map(({ query }) => query)).toEqual([]);
  });
});
