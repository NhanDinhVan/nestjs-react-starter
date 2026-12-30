import type { PostgresDataSourceOptions } from 'typeorm/driver/postgres/PostgresDataSourceOptions.js';

/** Connection settings shared by the API, the migration CLI and the tests. */
export function createDatabaseOptions(url: string) {
  return {
    type: 'postgres',
    url,
    connectTimeoutMS: 5_000,
    // Schema changes always go through migrations. Never enable this.
    synchronize: false,
    // Use PostgreSQL's built-in gen_random_uuid(), which needs no extension.
    uuidExtension: 'pgcrypto',
    installExtensions: false,
  } satisfies PostgresDataSourceOptions;
}
