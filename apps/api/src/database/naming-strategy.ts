import { DefaultNamingStrategy, type Table } from 'typeorm';

/**
 * Names constraints and indexes the way PostgreSQL does, such as "sessions_user_id_idx".
 * TypeORM's default is a hash, which says nothing in a migration or an error message.
 */
export class PostgresNamingStrategy extends DefaultNamingStrategy {
  override primaryKeyName(table: Table | string): string {
    return this.name(table, [], 'pkey');
  }

  override uniqueConstraintName(table: Table | string, columns: string[]): string {
    return this.name(table, columns, 'key');
  }

  /** The unique constraint behind a one-to-one relation. */
  override relationConstraintName(table: Table | string, columns: string[]): string {
    return this.name(table, columns, 'key');
  }

  override foreignKeyName(table: Table | string, columns: string[]): string {
    return this.name(table, columns, 'fkey');
  }

  override indexName(table: Table | string, columns: string[]): string {
    return this.name(table, columns, 'idx');
  }

  private name(table: Table | string, columns: string[], suffix: string): string {
    // The table may come with its schema, as in "public.users".
    const tableName = this.getTableName(table).split('.').at(-1);
    return [tableName, ...columns, suffix].join('_');
  }
}
