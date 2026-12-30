import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { Client } from 'pg';
import { DataSource, type MigrationInterface } from 'typeorm';

import { createDatabaseOptions } from '@src/database/database.options.js';
import { TEST_DATABASE_URL } from './test-database.js';

/** Recreates the test database from migrations, so every run also tests the migrations. */
export default async function setup(): Promise<void> {
  const url = new URL(TEST_DATABASE_URL);
  const database = url.pathname.slice(1);

  if (!database.endsWith('_test')) {
    throw new Error(`Refusing to reset "${database}": the test database name must end with _test`);
  }

  url.pathname = '/postgres';
  const client = new Client({ connectionString: url.href });
  await client.connect();
  const name = client.escapeIdentifier(database);
  await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${name}`);
  await client.end();

  const dataSource = new DataSource({
    ...createDatabaseOptions(TEST_DATABASE_URL),
    migrations: await loadMigrations(),
  });
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}

async function loadMigrations() {
  const directory = join(import.meta.dirname, '../../src/database/migrations');
  const files = (await readdir(directory)).filter((file) => file.endsWith('.ts')).sort();
  const modules = await Promise.all(
    files.map(
      (file) =>
        import(join(directory, file)) as Promise<Record<string, new () => MigrationInterface>>,
    ),
  );
  return modules.flatMap((module) => Object.values(module));
}
