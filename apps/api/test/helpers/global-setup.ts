import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { Client } from 'pg';
import { DataSource, type MigrationInterface } from 'typeorm';

import { buildDatabaseOptions } from '@database/database.options.js';
import { TEST_DATABASE_URL } from './test-database.js';

const TEST_DATABASE_SUFFIX = '_test';
const MAINTENANCE_DATABASE = 'postgres';
const MIGRATIONS_DIRECTORY = join(import.meta.dirname, '../../src/database/migrations');

export default async function setup(): Promise<void> {
  await recreateDatabase(TEST_DATABASE_URL);
  await runMigrations(TEST_DATABASE_URL);
}

async function recreateDatabase(databaseUrl: string): Promise<void> {
  const url = new URL(databaseUrl);
  const database = url.pathname.slice(1);

  if (!database.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `Refusing to reset "${database}": the test database name must end with ${TEST_DATABASE_SUFFIX}`,
    );
  }

  url.pathname = MAINTENANCE_DATABASE;

  const client = new Client({ connectionString: url.href });
  const name = client.escapeIdentifier(database);

  await client.connect();
  await client.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await client.query(`CREATE DATABASE ${name}`);
  await client.end();
}

async function runMigrations(databaseUrl: string): Promise<void> {
  const dataSource = new DataSource({
    ...buildDatabaseOptions(databaseUrl),
    migrations: await loadMigrations(),
  });

  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}

async function loadMigrations() {
  const files = (await readdir(MIGRATIONS_DIRECTORY)).filter((file) => file.endsWith('.ts')).sort();
  const modules = await Promise.all(
    files.map(
      (file) =>
        import(join(MIGRATIONS_DIRECTORY, file)) as Promise<
          Record<string, new () => MigrationInterface>
        >,
    ),
  );

  return modules.flatMap((module) => Object.values(module));
}
