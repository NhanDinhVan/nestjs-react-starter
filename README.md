# Source Base Monorepo

A monorepo template that serves as the **shared foundation for my personal projects** — every new project starts from this base and inherits the tooling, standards and architecture, instead of being set up from scratch.

## Status

Work in progress. The architecture, layout and tech stack below describe the target state; this table tracks what actually exists.

| Phase | Scope                                            | Status      |
| ----- | ------------------------------------------------ | ----------- |
| 0     | Monorepo foundation, tooling, CI                 | In progress |
| 1     | NestJS core, Prisma, Docker Compose              | In progress |
| 2     | First domain, auth, Redis/BullMQ/S3, API testing | Planned     |
| 3     | Web skeleton (Feature-Sliced Design)             | Planned     |
| 4     | End-to-end feature                               | Planned     |
| 5     | Template polish, deployment docs                 | Planned     |

## Getting started

Requires Node.js 24+ and pnpm 11.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm dev
```

The API runs at http://localhost:3000/api/health.

| Command             | Description                         |
| ------------------- | ----------------------------------- |
| `pnpm dev`          | Start all apps in watch mode        |
| `pnpm build`        | Build all packages and apps         |
| `pnpm test`         | Run all tests                       |
| `pnpm typecheck`    | Type-check apps, including tests    |
| `pnpm lint`         | Lint all packages with ESLint       |
| `pnpm format`       | Format the repository with Prettier |
| `pnpm format:check` | Check formatting without writing    |

## Architecture

Decisions are recorded in [docs/adr](docs/adr).

Both applications consume the same shared packages; API contracts are defined once in `packages/contracts` and enforced on both sides.

```
apps/web  (React SPA · FSD)
    │  REST · types validated by packages/contracts
    ▼
apps/api  (NestJS · modular)
    ├── PostgreSQL   (Prisma ORM)
    ├── Redis        (cache · BullMQ queues)
    └── AWS S3       (file storage)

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
│   ├── tsconfig/         # Shared TypeScript configs
│   └── utils/            # Common helpers
├── infra/                # docker-compose for local services
└── docs/                 # Roadmap, ADRs, learning notes
```

## Tech Stack

| Area         | Technologies                                                             |
| ------------ | ------------------------------------------------------------------------ |
| Monorepo     | pnpm workspaces · Turborepo                                              |
| API          | NestJS · PostgreSQL (Prisma) · Redis · BullMQ · AWS S3                   |
| Web          | React (Vite) · FSD · TanStack Query · Zustand · Tailwind CSS + shadcn/ui |
| Shared       | TypeScript · Zod · ESLint + Prettier · Vitest                            |
| Quality & CI | Husky · lint-staged · commitlint · GitHub Actions                        |
