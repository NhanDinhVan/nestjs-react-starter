# ADR-0004: Web architecture

- Status: Accepted
- Date: 2026-12-31

## Context

`apps/web` is a React single-page application. Like the API, it is the starting point for future personal projects, so it needs a structure that starts small and stays clear as pages are added.

We looked at how open-source React applications organise their code: Twenty, AFFiNE, Dify, Novu, Infisical, Logto, shadcn-admin and bulletproof-react, and at workout-cool and Liner, which use Feature-Sliced Design.

## Options considered

Structure:

1. **Folders by kind** (`components/`, `hooks/`, `pages/`), as in Novu, Infisical and Logto. Simple at first, but one feature ends up in several places.
2. **Modules by business area**, as in Twenty, AFFiNE and shadcn-admin. One question decides where a file goes. The rules between modules are up to each project.
3. **Feature-Sliced Design (FSD)**. Fixed layers with documented import rules and a linter. Deciding on a layer takes more thought, and few large open-source projects use it.

Routing:

1. **React Router**: the most widely used and easy to start with. Links and search parameters are not type-checked in its simpler modes.
2. **TanStack Router**: checks links with TypeScript and can validate search parameters with Zod. It generates one file and has more concepts to learn.

## Decision

Use Feature-Sliced Design with TanStack Router.

```
src/
├── app/        # Start-up, routes and global styles
├── pages/      # One folder per page
├── features/   # Actions that several pages offer, such as asking for a link by email
├── entities/   # Business data that several pages need, such as the current User
└── shared/     # API client and UI components without business meaning
```

Rules:

1. A layer imports only from layers below it: `app`, `pages`, `widgets`, `features`, `entities`, `shared`. Folders of the same layer do not import each other. Steiger enforces this.
2. Start in the page. Move code to a lower layer when a second page needs it, and create a layer only then.
3. Inside a page, feature or entity, group files by purpose: `ui/`, `api/`, `model/`.
4. Every page, feature and entity, and every folder in `shared/`, has an `index.ts` that exports what others may use. This differs from the API, where a folder with subfolders has none: FSD needs one entrance for each folder.
5. Imports use `./` for the same folder or below and an alias for the rest: `@app/`, `@pages/`, `@features/`, `@entities/`, `@shared/`. Files of one page reach each other in the same way: `@pages/home/api/logout`. ESLint rejects `../`.
6. Files in `app/routes/` connect an address to a page and decide who may see it: pages under `_authenticated/` need a User, pages under `_guest/` are for visitors who are not logged in. The root route waits until it is known who is logged in. This only chooses what to show; the API checks access to data. `routeTree.gen.ts` is generated: commit it, but never edit it.
7. Data from the API is loaded with TanStack Query through `fetchFromApi`, which checks the answer against a schema from `packages/contracts`. Failed requests throw an `ApiError`; decide what to do from its `code`, not from its message.
8. UI components come from shadcn/ui and are copied into `shared/ui/`, so they can be changed freely. Add only those in use.
9. Forms use React Hook Form with the request schema from `packages/contracts`, so the web app and the API check input by the same rules and show the same messages.
10. The browser reaches the web app and the API under one address. In development, Vite passes `/api` on to the API. Caddy does the same on a server ([ADR-0006](0006-deployment.md)), because the Session cookie belongs to one host.
11. Complete flows are tested in a real browser with Playwright, in `test/e2e/<area>/`. The tests use the built apps, a real database and real emails, and find elements by the text or label a User sees. Cases that need no browser belong in the API tests.

File names are `kebab-case` and components are `PascalCase`. The code style of [ADR-0001](0001-api-architecture.md) applies here too.

## Consequences

- The import rules are checked by tools, not by memory.
- The code of one business area, such as authentication, is spread over several pages and lower layers.
- Some decisions between `features` and `entities` will be a matter of taste. When in doubt, leave the code in the page.
- Browser tests are slower than API tests and need PostgreSQL, Redis and Mailpit, so they cover the main flows, not every case.
