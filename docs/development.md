# Development

## Commands

| Command                   | Description                                 |
| ------------------------- | ------------------------------------------- |
| `pnpm dev`                | Start all apps in watch mode                |
| `pnpm build`              | Build all packages and apps                 |
| `pnpm test`               | Run the API tests                           |
| `pnpm test:e2e`           | Test the built apps in a browser            |
| `pnpm typecheck`          | Type-check apps, including tests            |
| `pnpm lint`               | Run ESLint, and Steiger for the web         |
| `pnpm knip`               | Find unused files, exports and dependencies |
| `pnpm format`             | Format the repository with Prettier         |
| `pnpm format:check`       | Check formatting without writing            |
| `pnpm infra:up`           | Start PostgreSQL, Redis and Mailpit         |
| `pnpm infra:down`         | Stop them and keep the data                 |
| `pnpm db:generate <name>` | Create a migration from entity changes      |
| `pnpm db:migrate`         | Apply pending migrations                    |
| `pnpm db:revert`          | Undo the last migration                     |
| `pnpm db:check`           | Fail if a migration is missing              |

## Tests

`pnpm test` needs PostgreSQL and Redis. On every run it recreates a separate `app_test` database and clears Redis database 1. It never touches development data.

`pnpm test:e2e` needs PostgreSQL, Redis and Mailpit. It has its own `app_e2e_test` database, Redis database 2 and ports 3900 and 5273, so `pnpm dev` can keep running. Download the browser once before the first run, and again after an update of Playwright:

```bash
pnpm --filter @base/web exec playwright install chromium
```

To watch the tests step by step, run `pnpm build`, then `pnpm --filter @base/web test:e2e --ui`.

## Adding a feature

A feature called `notes` touches these places, usually in this order. The authentication code is an example of each.

1. **Database:** an entity in `apps/api/src/database/entities/notes/`, then a [migration](#changing-the-database-schema).
2. **Contracts:** the request and response schemas in `packages/contracts/src/schemas/note.schema.ts`.
3. **API:** the controller, service and module in `apps/api/src/modules/notes/`. Import the module in `app.module.ts`.
4. **API tests:** `apps/api/test/e2e/notes/`.
5. **Web:** the page in `apps/web/src/pages/notes/` and its address in `apps/web/src/app/routes/`. Put the route in `_authenticated/` if it needs a User.
6. **Browser tests:** only for the main flow, in `apps/web/test/e2e/notes/`.

Every API route requires a logged-in User unless it is marked `@Public()`. That does not limit whose data it returns: filter by the current User in the service.

The rules for naming and structure are in [ADR-0001](adr/0001-api-architecture.md) for the API and [ADR-0004](adr/0004-web-architecture.md) for the web app. To run slow work in the background, follow [ADR-0005](adr/0005-redis.md).

## Changing the database schema

1. Edit an entity in `apps/api/src/database/entities/<module>/`, or add one and export it from the `index.ts` next to it. Add a new `<module>` folder to `database.options.ts` too.
2. Run `pnpm db:generate <name>`, for example `pnpm db:generate add-user-name`.
3. Rewrite the generated file in `apps/api/src/database/migrations/` as one readable block of SQL, with `NULL` or `NOT NULL` on every column. A renamed column, or one with a new type, is generated as a drop and an add, which loses data: write `RENAME COLUMN` or `ALTER COLUMN ... TYPE` instead.
4. Run `pnpm db:migrate`, then `pnpm db:check` to confirm that the result matches the entities. CI runs both.
5. Commit the migration together with the entity. Never edit it after it has run anywhere else; add a new one instead.

## Adding a setting

Add the variable to the schema in `apps/api/src/configs/env.ts` and to `apps/api/.env.example`, then use it as `configs.MY_SETTING`. The API refuses to start when a setting is missing or invalid. For a server, also pass it to the API in `infra/production/docker-compose.yml`.

## Working with AI agents

The repository tells coding agents how to work on it:

- `AGENTS.md` holds the rules that matter most, and is read at the start. `CLAUDE.md` only points to it.
- `.agents/skills/` holds detailed instructions with examples for the API, the web app and the database. An agent loads one when the work touches that area.
- `.claude/skills/` links to the same files, because Claude Code looks there.

`.claude/settings.json` adds two things for Claude Code only. After each edit it runs `.claude/hooks/format-file.mjs`, which formats that file with Prettier. It also refuses edits of files that tools write, such as `routeTree.gen.ts`. Claude Code asks whether you trust the folder before it runs a hook.

On Windows, Git needs Developer Mode and `git config --global core.symlinks true` before you clone, or the links arrive as plain text files. Codex, Cursor and GitHub Copilot do not need them.

The skills repeat the rules of the ADRs on purpose: an ADR explains why, a skill shows how. When you change a rule, change both.
