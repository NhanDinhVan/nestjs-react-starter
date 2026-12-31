import { execFileSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { DataSource, type MigrationInterface } from 'typeorm';

import { buildDatabaseOptions } from '@database/database.options.js';
import { TEST_DATABASE_URL } from './test-database.js';

const MIGRATIONS_DIRECTORY = join(import.meta.dirname, '../../src/database/migrations');

export default async function setup(): Promise<void> {
  recreateDatabase(TEST_DATABASE_URL);
  await runMigrations(TEST_DATABASE_URL);
}

function recreateDatabase(databaseUrl: string): void {
  execFileSync('node', ['scripts/recreate-test-database.ts'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
  });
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
