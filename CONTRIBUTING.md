# Contributing

Thank you for helping. This project is a starting point that people copy, so it should stay small: what belongs here is what almost every project needs.

- **Found a bug?** Open an issue with the steps to see it, or send a pull request.
- **Have an idea for something new?** Open an issue before writing code, so we can check that it fits.
- **Found a security problem?** Do not open an issue. Follow [SECURITY.md](SECURITY.md).

## Working on the code

[Try it](README.md#try-it) explains the setup, and [Development](docs/development.md) the commands and how to add things.

Before you open a pull request, run what CI runs:

```bash
pnpm format:check
pnpm lint
pnpm knip
pnpm typecheck
pnpm test
pnpm test:e2e
```

## Rules

- Follow the structure and naming in [ADR-0001](docs/adr/0001-api-architecture.md) for the API and [ADR-0004](docs/adr/0004-web-architecture.md) for the web app. The linters check most of it.
- Cover a change in behaviour with a test. Prefer an API test; use a browser test for main flows only.
- Write a new ADR in `docs/adr/` when you choose between real alternatives, such as a new library or structure.
- When you change a rule, change it in the ADR and in the matching skill in `.agents/skills/`, which coding agents follow.
- Write code, comments and documentation in plain English.
- Keep a pull request to one topic. Start commit messages with `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `build:`, `ci:` or `chore:`.

Your contributions are published under the [MIT license](LICENSE).
