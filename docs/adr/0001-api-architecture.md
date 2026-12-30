# ADR-0001: API architecture

- Status: Accepted
- Date: 2026-12-30

## Context

`apps/api` is a NestJS application and the starting point for future personal projects. It needs a structure that is quick to work with for one person or a small team, and that can grow when a specific area becomes complex.

We looked at how 11 open-source NestJS projects organise their code: Hoppscotch, Cal.com, ToolJet, Amplication, AFFiNE, Ghostfolio, Teable, Immich, Vendure, Novu and Twenty.

## Options considered

1. **Feature modules**: everything for one feature lives in one folder. The most common approach in the projects reviewed (Hoppscotch, Cal.com, ToolJet and others).
2. **Folders by technical layer**: `controllers/`, `services/`, `repositories/` (Immich, similar in Vendure). Clear rules, but one change touches many folders.
3. **One class per use case** (Novu). Small, focused files, but many of them.
4. **Domain-Driven Design** with a framework-independent core (Teable v2). Suits complex domains, at the cost of many abstractions.

## Decision

Use feature modules.

```
src/
├── modules/<feature>/   # controller, service, module
├── database/            # Connection settings, entities and migrations
├── config/              # Environment validation
├── common/              # Code shared by several modules (when needed)
├── app.module.ts
├── app.setup.ts         # Settings shared by the server and e2e tests
└── main.ts
```

Rules:

1. Controllers handle HTTP and call services. They contain no business logic and never access the database.
2. Services contain business logic and may use TypeORM's `Repository` directly.
3. Extract a custom repository class only when a query is reused, or is long enough to hide the business logic.
4. A module reads another module's data through the services that module exports, not by querying its tables.
5. Code moves to `common/` only when at least two modules use it.
6. Imports use `./` for the same folder or below, `@src/` for anything else in `src/`, and the package name for code in another package. ESLint rejects `../`.
7. Entities live in `database/entities/<module>/`, one per file, where `<module>` is the module that owns them. Each of these folders has an `index.ts`, and `entities/index.ts` exports them all. Entity files import each other directly, not through `index.ts`, to avoid circular imports.
8. Each entity is registered with `TypeOrmModule.forFeature()` in exactly one module, which owns it. This is how rule 4 stays visible although entities share a folder.
9. Test through the HTTP API, in `test/e2e/`, with shared helpers in `test/helpers/`. Write a unit test only for complex logic, and put it next to the file it tests. Test files end in `.spec.ts`. Tests import with `@src/` and `@test/`; ESLint rejects `@test/` in production code.
10. `config/` and `database/entities/` export their contents through `index.ts`. Code outside the folder imports from there.

Naming:

- A folder that holds many items of one kind is plural (`modules`, `entities`, `migrations`). A folder for a single concern is singular (`database`, `config`).
- A module that manages a resource is plural (`users`). A module that provides a capability is singular (`auth`, `health`).
- Entity classes are singular (`User`) and tables are plural (`users`).

The same principle applies to the monorepo: code stays in its app until a second consumer needs it, both sides must agree on it, or it is repository-wide configuration. Database code therefore lives in `apps/api`, not in a shared package.

## Consequences

- A feature's logic can be understood and changed in one folder. Its tables are the exception: they are kept together so the whole data model is visible in one place.
- There is little boilerplate, and a complex module can adopt custom repositories or use cases on its own.
- Services depend on TypeORM, so testing their queries needs a real database.
- Rules 1, 4 and 8 are not enforced by tooling yet and rely on code review.
