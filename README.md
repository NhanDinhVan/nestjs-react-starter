# Source Base Monorepo

A monorepo template that serves as the **shared foundation for my personal projects** — every new project starts from this base and inherits the tooling, standards and architecture, instead of being set up from scratch.

## Status

Ready to start a project from. This table shows what is included.

| Phase | Scope                                    | Status |
| ----- | ---------------------------------------- | ------ |
| 0     | Monorepo foundation, tooling, CI         | Done   |
| 1     | NestJS core, TypeORM, Docker Compose     | Done   |
| 2     | Auth, emails, Redis, queues, API testing | Done   |
| 3     | Web app, auth pages, browser testing     | Done   |
| 4     | Docker images, deployment, backups       | Done   |

## Getting started

Requires Node.js 24+, pnpm 11 and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm infra:up
pnpm db:migrate
pnpm dev
```

The web app runs at http://localhost:5173 and the API at http://localhost:3000/api/health. Emails sent during development appear at http://localhost:8025.

| Command                   | Description                            |
| ------------------------- | -------------------------------------- |
| `pnpm dev`                | Start all apps in watch mode           |
| `pnpm build`              | Build all packages and apps            |
| `pnpm test`               | Run the API tests                      |
| `pnpm test:e2e`           | Test the built apps in a browser       |
| `pnpm typecheck`          | Type-check apps, including tests       |
| `pnpm lint`               | Run ESLint, and Steiger for the web    |
| `pnpm format`             | Format the repository with Prettier    |
| `pnpm format:check`       | Check formatting without writing       |
| `pnpm infra:up`           | Start PostgreSQL, Redis and Mailpit    |
| `pnpm infra:down`         | Stop them and keep the data            |
| `pnpm db:generate <name>` | Create a migration from entity changes |
| `pnpm db:migrate`         | Apply pending migrations               |
| `pnpm db:revert`          | Undo the last migration                |
| `pnpm db:check`           | Fail if a migration is missing         |

`pnpm test` needs PostgreSQL and Redis. On every run it recreates a separate `app_test` database and clears Redis database 1. It never touches development data.

`pnpm test:e2e` needs PostgreSQL, Redis and Mailpit. It has its own `app_e2e_test` database, Redis database 2 and ports 3900 and 5273, so `pnpm dev` can keep running. Download the browser once before the first run, and again after an update of Playwright:

```bash
pnpm --filter @base/web exec playwright install chromium
```

To watch the tests step by step, run `pnpm build`, then `pnpm --filter @base/web test:e2e --ui`.

### Changing the database schema

1. Edit an entity in `apps/api/src/database/entities/<module>/`, or add one and export it from the `index.ts` next to it. Add a new `<module>` folder to `database.options.ts` too.
2. Run `pnpm db:generate <name>`, for example `pnpm db:generate add-user-name`.
3. Review the generated file in `apps/api/src/database/migrations/` and simplify its SQL where that makes it easier to read. A renamed column can appear as a drop and an add, which loses data.
4. Run `pnpm db:migrate`, then `pnpm db:check` to confirm that the result matches the entities. CI runs both.
5. Commit the migration together with the entity. Never edit it after it has run anywhere else; add a new one instead.

## Deployment

`infra/production/` runs the built apps on a server with Docker. [docs/deployment.md](docs/deployment.md) covers the first deployment, updates, backups and how to restore them.

## Architecture

Decisions are recorded in [docs/adr](docs/adr), and the behaviour of larger features in [docs/specs](docs/specs). [GLOSSARY.md](GLOSSARY.md) defines the words used in the code.

Both applications consume the same shared packages; API contracts are defined once in `packages/contracts` and enforced on both sides.

```
apps/web  (React SPA · FSD)
    │  REST · types validated by packages/contracts
    ▼
apps/api  (NestJS · modular)
    ├── PostgreSQL   (TypeORM)
    └── Redis        (rate limits · BullMQ queues)

packages/*  — shared libraries & configs used by both apps
```

### Project layout

```
source-base-monorepo/
├── apps/
│   ├── api/              # NestJS REST API
│   └── web/              # React SPA (Feature-Sliced Design)
├── packages/
│   ├── contracts/        # Zod schemas shared between API & Web
│   ├── eslint-config/    # Shared ESLint config
│   └── tsconfig/         # Shared TypeScript configs
├── infra/
│   ├── local/            # PostgreSQL, Redis and Mailpit for development
│   └── production/       # Runs the built apps, with scripts to deploy, back up and restore
└── docs/                 # Decisions (ADRs), specs and deployment
```

## Tech Stack

| Area         | Technologies                                                              |
| ------------ | ------------------------------------------------------------------------- |
| Monorepo     | pnpm workspaces · Turborepo                                               |
| API          | NestJS · PostgreSQL (TypeORM) · Redis · BullMQ                            |
| Web          | React (Vite) · FSD · TanStack Router and Query · Tailwind CSS + shadcn/ui |
| Shared       | TypeScript · Zod · ESLint + Prettier · Vitest · Playwright                |
| Deployment   | Docker Compose · Caddy                                                    |
| Quality & CI | GitHub Actions                                                            |
