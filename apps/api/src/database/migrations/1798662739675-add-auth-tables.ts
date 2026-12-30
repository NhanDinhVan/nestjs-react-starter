import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAuthTables1798662739675 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
        ADD COLUMN password_hash text NULL,
        ADD CONSTRAINT users_email_lowercase CHECK (email = lower(email));

      CREATE TABLE sessions (
        id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
        token_hash     text        NOT NULL UNIQUE,
        user_id        uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        created_at     timestamptz NOT NULL,
        last_active_at timestamptz NOT NULL,
        expires_at     timestamptz NOT NULL,
        mfa            text        NULL,
        metadata       jsonb       NULL
      );
      CREATE INDEX ON sessions (user_id);
      CREATE INDEX ON sessions (expires_at);

      CREATE TABLE email_tokens (
        id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
        token_hash  text        NOT NULL UNIQUE,
        user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        purpose     text        NOT NULL,
        email       text        NOT NULL,
        fingerprint text        NULL,
        created_at  timestamptz NOT NULL,
        expires_at  timestamptz NOT NULL
      );
      CREATE INDEX ON email_tokens (user_id);
      CREATE INDEX ON email_tokens (expires_at);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE email_tokens;
      DROP TABLE sessions;
      ALTER TABLE users
        DROP CONSTRAINT users_email_lowercase,
        DROP COLUMN password_hash;
    `);
  }
}
