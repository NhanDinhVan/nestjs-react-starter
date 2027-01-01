<div align="center">

<h1><img src="docs/images/banner.svg" alt="NestJS + React Starter"></h1>

<p>
  <a href="https://github.com/NhanDinhVan/nestjs-react-starter/actions/workflows/ci.yml"><img src="https://github.com/NhanDinhVan/nestjs-react-starter/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&amp;logoColor=white" alt="NestJS">
  <img src="https://img.shields.io/badge/React-20232A?logo=react" alt="React">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&amp;logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Redis-DC382D?logo=redis&amp;logoColor=white" alt="Redis">
  <img src="https://img.shields.io/badge/Docker-2496ED?logo=docker&amp;logoColor=white" alt="Docker">
</p>

[Try it](#try-it) · [Make it yours](#make-it-yours) · [How it fits together](#how-it-fits-together) · [Documentation](#documentation)

</div>

A TypeScript monorepo to start a web application from: a NestJS API, a React app, and everything around them that takes days to set up. Each decision behind it is written down, so you can understand it and change it.

<p align="center">
  <img src="docs/images/demo.gif" alt="A User registers, opens the email, chooses a password and is logged in" width="760">
</p>

## What is included

|                        |                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Accounts**           | Registration by email, login, logout and password reset. Sessions are kept in PostgreSQL, and login attempts and emails are limited. |
| **API**                | NestJS with PostgreSQL, TypeORM and migrations. Emails go through a BullMQ queue and are tried again when the mail service is down.  |
| **Web app**            | React with Vite, TanStack Router and Query, Tailwind CSS and shadcn/ui, organised with Feature-Sliced Design.                        |
| **Shared schemas**     | One Zod schema checks the form in the browser and the request in the API, and gives both sides their types.                          |
| **Tests**              | The API against a real database, and the main flows in a real browser with Playwright.                                               |
| **Deployment**         | Docker images, HTTPS with Caddy, and scripts to deploy, back up and restore on one server.                                           |
| **Architecture rules** | Checked by ESLint and Steiger, not only written in a document.                                                                       |
| **AI agents**          | `AGENTS.md` and three skills teach coding agents the structure and style, with examples from this code.                              |

**Not included:** login with Google or others, roles and permissions, server-side rendering, file uploads and translations. Add them when your project needs them.

The deployment has been tested with Docker on a local machine, but not yet on a public server.

## Try it

You need Node.js 24 or later, pnpm 11 and Docker.

```bash
git clone https://github.com/NhanDinhVan/nestjs-react-starter.git
cd nestjs-react-starter
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm infra:up
pnpm db:migrate
pnpm dev
```

Open http://localhost:5173 and create an account. No email leaves your machine: read it at http://localhost:8025.

## Make it yours

1. Press **Use this template** on GitHub to get a repository with a clean history, and clone it.
2. Replace the example name. This needs Perl, which macOS, Linux and Git Bash have:

   ```bash
   git grep -lz "Source Base" | xargs -0 perl -pi -e 's/Source Base/My App/g'
   git grep -lz "source-base" | xargs -0 perl -pi -e 's/source-base/my-app/g'
   ```

3. Set your own `name` and `description` in `package.json`, and replace this README.
4. Keep the copyright notice in `LICENSE`, and add your own if you like.
5. Build your first feature. [Development](docs/development.md#adding-a-feature) lists the steps.

## How it fits together

<img src="docs/images/architecture.svg" alt="The browser uses one address. Vite or Caddy sends / to the React app and /api to the NestJS API. The API uses PostgreSQL for data and sessions, Redis for limits and the email queue, and a mail service. The API and the React app share Zod schemas.">

```
├── apps/
│   ├── api/              # NestJS API
│   └── web/              # React app
├── packages/
│   ├── contracts/        # Zod schemas shared by the API and the web app
│   ├── eslint-config/
│   └── tsconfig/
├── infra/
│   ├── local/            # PostgreSQL, Redis and Mailpit for development
│   └── production/       # Runs the built apps on a server
└── docs/
```

## Documentation

| Read this                                      | To learn                                                                            |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| [Development](docs/development.md)             | Commands, tests, adding a feature, changing the database and working with AI agents |
| [Deployment](docs/deployment.md)               | Setting up a server, updating, backups and recovery                                 |
| [Decisions](docs/adr)                          | Why it is built this way, and what was rejected                                     |
| [Authentication spec](docs/specs/0001-auth.md) | How accounts behave, including the accepted weaknesses                              |
| [Glossary](GLOSSARY.md)                        | What words such as User and Session mean in the code                                |

## Contributing

Bug reports, questions and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security problems [privately](SECURITY.md).

## License

[MIT](LICENSE)
