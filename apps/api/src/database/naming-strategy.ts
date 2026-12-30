import { DefaultNamingStrategy, type Table } from 'typeorm';

export class PostgresNamingStrategy extends DefaultNamingStrategy {
  override primaryKeyName(table: Table | string): string {
    return this.buildConstraintName(table, [], 'pkey');
  }

  override uniqueConstraintName(table: Table | string, columns: string[]): string {
    return this.buildConstraintName(table, columns, 'key');
  }

  override relationConstraintName(table: Table | string, columns: string[]): string {
    return this.buildConstraintName(table, columns, 'key');
  }

  override foreignKeyName(table: Table | string, columns: string[]): string {
    return this.buildConstraintName(table, columns, 'fkey');
  }

  override indexName(table: Table | string, columns: string[]): string {
    return this.buildConstraintName(table, columns, 'idx');
  }

  private buildConstraintName(table: Table | string, columns: string[], suffix: string): string {
    const tableName = this.getTableName(table).split('.').at(-1);

    return [tableName, ...columns, suffix].join('_');
  }
}
