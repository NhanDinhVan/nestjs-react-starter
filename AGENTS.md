# Working in this repository

A pnpm and Turborepo monorepo: a NestJS API and a React app that share Zod schemas.

```
apps/api/             NestJS, TypeORM, PostgreSQL, Redis with BullMQ
apps/web/             React, Vite, TanStack Router and Query, Feature-Sliced Design
packages/contracts/   Zod schemas and enums that both apps use
infra/local/          Docker services for development
infra/production/     Docker Compose, Caddy and scripts for a server
```

## Load the skill first

Read the matching skill before you write or review code, also for a small change. Each one holds the rules, examples and checks for its area. If your tool does not load skills by itself, open the file.

| You touch                                                   | Skill             | File                                      |
| ----------------------------------------------------------- | ----------------- | ----------------------------------------- |
| `apps/api`, `packages/contracts`                            | `api-code`        | `.agents/skills/api-code/SKILL.md`        |
| `apps/web`                                                  | `web-code`        | `.agents/skills/web-code/SKILL.md`        |
| `apps/api/src/database`: an entity, a column or a migration | `database-change` | `.agents/skills/database-change/SKILL.md` |

## Rules that are broken most often

1. **Keep a value where it is used.** Move it to `commons/` only when several files use it, when code compares against it, or when it is a setting. Count the uses before you extract.
2. **Controllers only pass on.** They take the request, call one service method and return its result. Converting data is the service's job.
3. **Convert only when data changes.** When an object already fits the type, return it.
4. **Comment the reason, never the action.** Write one only where the code cannot show why, such as a race condition. Most files have none.
5. **Separate steps with a blank line,** and move details into private methods, so a public method reads as a list of steps.
6. **Name things by pattern:** `convertNoteToNoteResponse`, `buildMailOptions`, `createNoteRequestSchema`, `noteResponseSchema`. Constants, enums and enum members are `UPPER_CASE`.
7. **Group files by module** wherever files of several modules meet: `database/entities/notes/`, `test/e2e/notes/`. A folder holds one kind of thing.
8. **Return only the current User's data.** Being logged in does not limit whose rows a query finds: filter by `userId`.
9. **Read settings from `configs`,** never from `process.env` or `ConfigService`.
10. **Write plain English** in code, comments and messages, and use these words: User (not account or member), Session (not login), register (not sign up), log in, log out.

## Adding a feature

Work in this order, and finish each step before the next one.

1. Entity and migration. Done when `pnpm db:check` reports no changes.
2. Request and response schemas in `packages/contracts`. Done when `pnpm --filter @base/contracts build` passes; the apps read the built files.
3. Module, controller and service, imported in `app.module.ts`.
4. API tests. Done when they cover a visitor, invalid input, and another User asking for the same data.
5. Page and route in the web app.
6. One browser test, for the main flow only.

Build what was asked. Leave out options, abstractions and packages nobody needs yet.

## Before you say it is done

Run these from the root. The services must be up: `pnpm infra:up`.

```bash
pnpm format
pnpm lint
pnpm knip          # unused files, exports and dependencies
pnpm typecheck
pnpm test
pnpm test:e2e      # when the web app or a contract changed
```

When `pnpm knip` reports something, delete it, or drop its `export` if only its own file uses it. Change `knip.json` only for a file that a tool loads by its path.

Then reread your whole diff against the checklist at the end of each skill you loaded, and fix what you find. Report what you ran and what failed.

Ask before you add a dependency, edit a migration that has already run, commit or push. Versions of dependencies belong in the catalog of `pnpm-workspace.yaml`.
