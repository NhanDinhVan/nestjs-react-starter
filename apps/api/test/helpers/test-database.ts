/** Tests never use DATABASE_URL, so they cannot touch development data. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://app:app@localhost:5432/app_test';
