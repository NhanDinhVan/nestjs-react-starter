import type { PostgresDataSourceOptions } from 'typeorm/driver/postgres/PostgresDataSourceOptions.js';

import * as authEntities from './entities/auth/index.js';
import * as usersEntities from './entities/users/index.js';
import { PostgresNamingStrategy } from './naming-strategy.js';

const ENTITIES = [...Object.values(authEntities), ...Object.values(usersEntities)];

export function buildDatabaseOptions(url: string) {
  return {
    type: 'postgres',
    url,
    connectTimeoutMS: 5_000,

    entities: ENTITIES,
    namingStrategy: new PostgresNamingStrategy(),
    synchronize: false,

    // Makes TypeORM use gen_random_uuid(), which PostgreSQL has built in. Nothing is installed.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  } satisfies PostgresDataSourceOptions;
}
