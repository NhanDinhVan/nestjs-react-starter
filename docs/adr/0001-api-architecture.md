# ADR-0001: API architecture

- Status: Accepted
- Date: 2026-12-30

## Context

`apps/api` is a NestJS application and the starting point for future projects. It needs a structure that is quick to work with for one person or a small team, and that can grow when a specific area becomes complex.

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
├── infrastructures/     # Technical services shared by modules: mail, redis, later storage
├── database/            # Connection settings, entities and migrations
├── configs/             # Environment variables, checked at start-up
├── commons/             # Code that supports the modules, by kind: constants, enums, interfaces, filters...
├── app.module.ts
├── app.setup.ts         # Settings shared by the server and e2e tests
└── main.ts
```

Rules:

1. Controllers declare routes, pass the request data to a service and return its result. They contain no logic, not even conversion, and never access the database; ESLint rejects TypeORM there. The service returns data whose fields match the response.
2. Services contain business logic and may use TypeORM's `Repository` directly.
3. Extract a custom repository class only when a query is reused, or is long enough to hide the business logic.
4. A module reads another module's data through the services that module exports, not by querying its tables.
5. A module contains only its controller, module and service, plus `dtos/` and `interfaces/` when needed. Everything else, such as constants, enums, filters, guards, strategies and stores, lives in `commons/<kind>/`. Folders in `commons/` have no subfolders. Business modules get their own files there, named after the module (`auth.constant.ts`, `auth-session.store.ts`), and everything technical, such as the database, health checks and mail, shares the `app` file (`app.interface.ts`). A technical topic with many entries gets its own file, such as `error.constant.ts`. Commons may use the database but never a module; ESLint enforces this. Request and response shapes shared with the web app belong in `packages/contracts`, not in `dtos/`.
6. Imports use `./` for the same folder or below and an alias for the rest: `@commons/`, `@configs`, `@database/`, `@infrastructures/`, `@modules/`, and `@src/` for files directly in `src/`. Code in another package is imported by package name. ESLint rejects `../`.
7. Entities live in `database/entities/<module>/`, one per file, where `<module>` is the module that owns them. Each new folder is added to `database.options.ts`. Entity files import each other directly, not through `index.ts`, to avoid circular imports.
8. Each entity is registered with `TypeOrmModule.forFeature()` in exactly one module, which owns it. This is how rule 4 stays visible although entities share a folder.
9. Test through the HTTP API, in `test/e2e/`, with shared helpers in `test/helpers/`. Write a unit test only for complex logic, and put it next to the file it tests. Test files end in `.spec.ts`. Tests also have the `@test/` alias; ESLint rejects `@test/` in production code.
10. A folder that contains only files has an `index.ts`, and code outside imports from the folder: `@database/entities/users`, `@commons/constants`. A folder with subfolders has none. Modules never have one, which ESLint enforces; import their files directly, as in `@modules/users/users.service.js`.
11. `modules/` holds business features and `infrastructures/` holds technical services. Modules use infrastructures, never the other way round; ESLint enforces this. An infrastructure service receives plain data, such as the link to put in an email.
12. Infrastructure folders are named after what they do (`storage`), not after a vendor (`s3`). `redis` is an exception, explained in [ADR-0005](0005-redis.md). Email texts live together in `infrastructures/mail/`.
13. Outside `commons/`, a shared folder that holds files of several modules has one subfolder per module, with the same name as in `modules/`: `database/entities/auth/`, `infrastructures/mail/mails/auth/`, `test/e2e/auth/`.
14. Settings from the environment are read once, in `configs/env.ts`, which stops the API if one is missing or invalid. Use them as `configs.REDIS_URL`; do not read `process.env` anywhere else in `src/`. ESLint enforces this.
15. A folder holds one kind of thing. Divide it by purpose before files of different kinds pile up, as in `infra/local/` and `infra/production/`. Keep the usual file names, such as `docker-compose.yml`, instead of adding a suffix.

Naming:

- A folder that holds many items of one kind is plural (`modules`, `commons`, `infrastructures`, `configs`, `entities`, `migrations`). A folder for a single concern is singular (`database`).
- A module that manages a resource is plural (`users`). A module that provides a capability is singular (`auth`, `health`).
- Entity classes are singular (`User`) and tables are plural (`users`).
- Constants, enums and enum members are `UPPER_CASE`. ESLint enforces this for enums.
- A function that turns one thing into another names both: `convertUserToUserResponse`. The same goes for `combine...To...`. A function that creates something from settings is `build...`: `buildDatabaseOptions`.
- Zod schemas in `packages/contracts` are `camelCase` and end in `Schema`. The type has the same name in `PascalCase` without `Schema`:

  | What it describes            | Schema               | Type           |
  | ---------------------------- | -------------------- | -------------- |
  | Data a client sends          | `loginRequestSchema` | `LoginRequest` |
  | Data the API returns         | `userResponseSchema` | `UserResponse` |
  | One field, used in the above | `emailSchema`        | Only if needed |

Code style:

- Extract only what needs it. A value moves to `commons/` when several files use it, when code compares against it (an enum), or when it is a setting people look for in one place, such as how long a Session lasts. Error codes and messages also live together. Everything else stays where it is used: routes in the controller, the subject of an email in its class, validation limits in the schema. The same goes for interfaces and exception classes.
- Leave no bare string or number whose meaning a reader has to guess, and no name repeated as text in several files. Use an enum for names that code compares or that will grow, such as `QUEUE_NAME`.
- Move a value to `packages/contracts` when the web app needs it too.
- A public method reads as a list of steps. Details go to private methods below it.
- Add a `convert...To...` function only when the data really changes. If the object already fits, return it as it is.
- Comment only complex logic whose reason the code cannot show, such as a race condition or a timing attack. Names explain the rest.
- Blank lines separate the steps of a function. ESLint enforces the common cases.

The same principle applies to the monorepo: code stays in its app until a second consumer needs it, both sides must agree on it, or it is repository-wide configuration. Database code therefore lives in `apps/api`, not in a shared package.

## Consequences

- A module is small and always looks the same. The price is that a feature is spread out: its tables are in `database/`, its emails in `infrastructures/mail/` and its supporting code in `commons/`, under the same module name.
- There is little boilerplate, and a complex module can adopt custom repositories or use cases on its own.
- Services depend on TypeORM, so testing their queries needs a real database.
- Rules 4 and 8, and the part of rule 1 about logic, are not enforced by tooling yet and rely on code review.
