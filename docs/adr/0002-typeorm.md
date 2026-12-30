# ADR-0002: TypeORM for database access

- Status: Accepted
- Date: 2026-12-30

## Context

`apps/api` stores data in PostgreSQL. We want a code-first workflow: tables are described in TypeScript next to the feature that uses them, and schema changes are reviewed as migrations.

## Options considered

1. **Prisma**: strong type safety, but schema-first by default, with a separate schema language and generated code.
2. **Drizzle**: code-first, close to SQL, with the most precise types. At the time of writing, version 1.0 is a release candidate that changes the migration layout, and there is no command to revert a migration.
3. **MikroORM**: code-first and stable, with a smaller community. Its NestJS package is maintained by the MikroORM project.
4. **TypeORM**: code-first with decorators, stable since 1.0, an official NestJS package, and revertible migrations.

## Decision

Use TypeORM.

- Entities live in `src/modules/<feature>/`. Migrations live in `src/database/migrations/`.
- `synchronize` is always off. Every schema change is a reviewed migration.
- Database columns use `snake_case`; TypeScript properties use `camelCase`.
- Tests run against a real PostgreSQL database that is recreated from migrations.

## Consequences

- Entities follow the same class and decorator style as the rest of NestJS.
- A test fails when an entity changes without a matching migration.
- TypeORM does not reflect loaded relations in its types: a relation that was not loaded is `undefined` at runtime even if its type says otherwise. Tests need to cover queries that use relations.
- Generated migrations need review, because a rename can be generated as a drop and an add.
