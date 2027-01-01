---
name: database-change
description: Changes the PostgreSQL schema through TypeORM entities and readable migrations without losing data. Use when adding or editing a table, column, index, constraint or relation, when writing or reviewing files in apps/api/src/database/entities or apps/api/src/database/migrations, or when db:check, db:generate or db:migrate fails.
---

# Changing the database

The entity describes the table, and a migration you have rewritten by hand changes it. TypeORM never changes the schema by itself.

## Steps

1. **Edit the entity** in `apps/api/src/database/entities/<module>/`. The folder has the same name as the module that owns the table.
2. **For a new entity,** export it from the `index.ts` next to it, and register it with `TypeOrmModule.forFeature([Note])` in the module that owns it, and in no other.
3. **For a new folder,** add it to `ENTITIES` in `database/database.options.ts`:

   ```ts
   import * as notesEntities from './entities/notes/index.js';

   const ENTITIES = [
     ...Object.values(authEntities),
     ...Object.values(notesEntities),
     ...Object.values(usersEntities),
   ];
   ```

4. **Apply what is pending:** `pnpm db:migrate`. The next command compares with the real database.
5. **Generate:** `pnpm db:generate add-notes`. The name is in kebab-case and says what changes.
6. **Rewrite the generated file** as shown below.
7. **Apply and compare:** `pnpm db:migrate`, then `pnpm db:check`. Done when it prints `No changes in database schema were found`.
8. **Try the way back** if `down` does more than drop something: `pnpm db:revert`, then `pnpm db:migrate`.

Commands run from the root and need `pnpm infra:up`.

## Entity

One class per file, named `<singular>.entity.ts`.

```ts
@Entity('notes')
export class Note {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text', nullable: true })
  content!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
```

- The class is singular and the table plural. Columns are `snake_case`, set with `name`, and properties `camelCase`.
- Give every column a `type`: `text` for strings, `timestamptz` for moments, `uuid` for ids.
- A column that can be empty has `nullable: true` and the type `| null`.
- A relation is optional (`user?: User`), because it is `undefined` until a query loads it. Keep the id next to it (`userId`).
- Index the columns you filter by, foreign keys included. PostgreSQL does not do that for you.
- Mark a secret with `select: false`, as `passwordHash` is, and select it only where it is needed.
- Import another entity from its own file, not from the folder, or the imports run in a circle:

  ```ts
  // WRONG
  import { User } from '@database/entities/users';

  // RIGHT, inside database/entities only
  import { User } from '@database/entities/users/user.entity.js';
  ```

## Migration

The generated file is a draft. Merge its statements into one readable block of SQL.

```ts
// WRONG: left as generated
name = 'AddNotes1798818634768';

public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
        CREATE TABLE "notes" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "user_id" uuid NOT NULL,
            "content" text,
            CONSTRAINT "notes_pkey" PRIMARY KEY ("id")
        )
    `);
  await queryRunner.query(`CREATE INDEX "notes_user_id_idx" ON "notes" ("user_id")`);
  await queryRunner.query(`ALTER TABLE "notes" ADD CONSTRAINT "notes_user_id_fkey" FOREIGN KEY ...`);
}
```

```ts
// RIGHT
export class AddNotes1798818634768 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE notes (
        id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
        title      text        NOT NULL,
        content    text        NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX ON notes (user_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE notes;`);
  }
}
```

- Write `NULL` or `NOT NULL` on every column except the primary key, so nobody has to know the default.
- Put keys, unique rules and references on the column. Let PostgreSQL name them: the project's naming strategy expects its names. Name only `CHECK` constraints, the same as in `@Check()`.
- Align names, types and rules in columns. Leave out quotes, the `name` property and `public`.
- Keep the class name and its timestamp. They decide the order, and the database remembers them.
- `down` undoes everything `up` did, in reverse order.

## Changes that can lose data or fail

| Change                          | The danger                                           | Write this instead                                                               |
| ------------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------- |
| Rename a column                 | Generated as a drop and an add: the data is gone     | `ALTER TABLE notes RENAME COLUMN title TO name;`                                 |
| Add a column that is `NOT NULL` | Fails when the table has rows                        | Add it as `NULL`, fill it with `UPDATE`, then `SET NOT NULL`, in one migration   |
| Change a type or length         | Generated as a drop and an add: the data is gone     | `ALTER TABLE notes ALTER COLUMN title TYPE varchar(200) USING left(title, 200);` |
| Drop a column or table          | No way back: `down` restores the shape, not the data | Say so to the person you work for, and wait for their answer                     |

PostgreSQL keeps the old names of indexes and constraints when a column is renamed, and `pnpm db:check` then fails. Rename them in the same migration:

```sql
ALTER TABLE notes RENAME COLUMN user_id TO owner_id;
ALTER INDEX notes_user_id_idx RENAME TO notes_owner_id_idx;
ALTER TABLE notes RENAME CONSTRAINT notes_user_id_fkey TO notes_owner_id_fkey;
```

Never edit a migration that has run anywhere other than your own machine. Add a new one.

## Before you say it is done

- [ ] `pnpm db:check` reports no changes.
- [ ] `pnpm test` passes. It builds its database from the migrations.
- [ ] The migration is one readable block, with `NULL` or `NOT NULL` on every column.
- [ ] Every column that queries filter by has an index.
- [ ] The entity is in the folder of its module, exported, and registered in one module only.
- [ ] No existing data is lost, or the person you work for agreed to it.
