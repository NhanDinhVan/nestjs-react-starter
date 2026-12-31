import { Redis } from 'ioredis';
import { Client } from 'pg';

const TEST_DATABASE_SUFFIX = '_test';
const MAINTENANCE_DATABASE = 'postgres';

const DEVELOPMENT_REDIS_DATABASE = 0;

const { DATABASE_URL, REDIS_URL } = process.env;

if (!DATABASE_URL || !REDIS_URL) {
  throw new Error('DATABASE_URL or REDIS_URL is missing');
}

await recreateDatabase(DATABASE_URL);
await clearRedis(REDIS_URL);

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

async function clearRedis(redisUrl: string): Promise<void> {
  const redis = new Redis(redisUrl, { lazyConnect: true });

  if (redis.options.db === DEVELOPMENT_REDIS_DATABASE) {
    throw new Error(`Refusing to clear Redis database ${DEVELOPMENT_REDIS_DATABASE}`);
  }

  await redis.connect();
  await redis.flushdb();
  await redis.quit();
}
