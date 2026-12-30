import type { EmailTokenStore as EmailTokenStoreContract } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { EmailToken } from '@database/entities/auth';
import {
  connectToTestDatabase,
  createUserForContractId,
  UNUSED_STORAGE,
  convertUserIdToContractId,
  convertContractIdToUserId,
} from '@test/helpers/store-contract.js';
import { EmailTokenStore } from './auth-email-token.store.js';

describe('EmailTokenStore', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await connectToTestDatabase();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  const createStore = (): EmailTokenStoreContract => {
    const store = new EmailTokenStore(dataSource.getRepository(EmailToken), UNUSED_STORAGE);

    return {
      saveEmailToken: async (record) =>
        store.saveEmailToken({
          ...record,
          userId: await createUserForContractId(dataSource, record.userId),
        }),
      consumeEmailToken: async (id, purpose) => {
        const record = await store.consumeEmailToken(id, purpose);

        return record && { ...record, userId: convertUserIdToContractId(record.userId) };
      },
      deleteUserEmailTokens: (id, purpose) =>
        store.deleteUserEmailTokens(convertContractIdToUserId(id), purpose),
    };
  };

  const cases = authenticationStoreContract(() => ({ emailTokens: createStore() }), {
    contracts: ['emailTokens'],
    concurrent: true,
  });

  it.each(cases)('$name', ({ run }) => run());
});
