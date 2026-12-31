import { Client } from 'pg';

const TEST_DATABASE_SUFFIX = '_test';
const MAINTENANCE_DATABASE = 'postgres';

const { DATABASE_URL } = process.env;

if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is missing');
}

await recreateDatabase(DATABASE_URL);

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
