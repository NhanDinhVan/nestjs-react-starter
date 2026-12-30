import type { PostgresDataSourceOptions } from 'typeorm/driver/postgres/PostgresDataSourceOptions.js';

import * as entities from './entities/index.js';
import { PostgresNamingStrategy } from './naming-strategy.js';

/** Connection settings shared by the API, the migration CLI and the tests. */
export function createDatabaseOptions(url: string) {
  return {
    type: 'postgres',
    url,
    entities: Object.values(entities),
    namingStrategy: new PostgresNamingStrategy(),
    connectTimeoutMS: 5_000,
    // Schema changes always go through migrations. Never enable this.
    synchronize: false,
    // Use PostgreSQL's built-in gen_random_uuid(), which needs no extension.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  } satisfies PostgresDataSourceOptions;
}
