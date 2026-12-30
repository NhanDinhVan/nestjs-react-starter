import type { SessionRecord, SessionStore as SessionStoreContract } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import type { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, it } from 'vitest';

import { Session } from '@database/entities/auth';
import {
  connectToTestDatabase,
  createUserForContractId,
  UNUSED_STORAGE,
  convertUserIdToContractId,
  convertContractIdToUserId,
} from '@test/helpers/store-contract.js';
import { SessionStore } from './auth-session.store.js';

describe('SessionStore', () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await connectToTestDatabase();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  const createStore = (): SessionStoreContract => {
    const store = new SessionStore(dataSource.getRepository(Session), UNUSED_STORAGE);
    const toContract = (record: SessionRecord) => ({
      ...record,
      userId: convertUserIdToContractId(record.userId),
    });

    return {
      createSession: async (record) =>
        store.createSession({
          ...record,
          userId: await createUserForContractId(dataSource, record.userId),
        }),
      getSession: async (id) => {
        const record = await store.getSession(id);

        return record && toContract(record);
      },
      listUserSessions: async (id) =>
        (await store.listUserSessions(convertContractIdToUserId(id))).map(toContract),
      deleteUserSessions: (id) => store.deleteUserSessions(convertContractIdToUserId(id)),
      deleteSession: (id) => store.deleteSession(id),
      touchSession: (id, at) => store.touchSession(id, at),
    };
  };

  const cases = authenticationStoreContract(() => ({ sessions: createStore() }), {
    contracts: ['sessions'],
    concurrent: true,
  });

  it.each(cases)('$name', ({ run }) => run());
});
