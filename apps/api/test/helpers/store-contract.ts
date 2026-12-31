import type { AuthenticationStorage } from '@nestjs/authentication';
import { DataSource } from 'typeorm';

import { buildDatabaseOptions } from '@database/database.options.js';
import { User } from '@database/entities/users';
import { TEST_DATABASE_URL } from './test-services.js';

export const UNUSED_STORAGE = {
  registerSource: () => undefined,
} as unknown as AuthenticationStorage;

export function connectToTestDatabase(): Promise<DataSource> {
  return new DataSource(buildDatabaseOptions(TEST_DATABASE_URL)).initialize();
}

/**
 * The tests of the authentication package invent User ids such as "user-<uuid>" and do not create
 * the Users. Our tables need a real User with a uuid, so these translate between the two.
 */
export const convertContractIdToUserId = (contractId: string) => contractId.replace(/^user-/, '');
export const convertUserIdToContractId = (userId: string) => `user-${userId}`;

export async function createUserForContractId(
  dataSource: DataSource,
  contractId: string,
): Promise<string> {
  const id = convertContractIdToUserId(contractId);

  await dataSource
    .getRepository(User)
    .createQueryBuilder()
    .insert()
    .values({ id, email: `${id}@example.com` })
    .orIgnore()
    .execute();

  return id;
}
