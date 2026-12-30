import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1798662731077 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
        email      text        NOT NULL UNIQUE,
        created_at timestamptz NOT NULL DEFAULT now()
      );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE users;`);
  }
}
