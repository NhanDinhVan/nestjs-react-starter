# ADR-0006: Docker images on one server

- Status: Accepted
- Date: 2027-01-01

## Context

Projects built from this base need a way onto the internet. Most will be small and run by one person, so low cost and little upkeep matter more than handling many visitors. Some may move to a cloud platform later.

## Options considered

Where to run:

1. **One rented server with Docker Compose.** Cheap, easy to understand, and the same at every provider. We look after updates and backups ourselves.
2. **AWS ECS.** AWS replaces failed containers and can update without interruption. It costs several times more even when nobody visits, and takes much more to set up.
3. **A platform such as Railway or Render.** The least work, but the setup depends on that platform.

What stands in front:

1. **Caddy.** Gets and renews HTTPS certificates by itself, with a short configuration.
2. **Nginx.** The most widely used, but certificates usually need a second tool.
3. **Traefik.** Also handles certificates, but does not serve the files of the web app.

## Decision

Build Docker images and run them with Compose on one server, behind Caddy. Everything for the server is in `infra/production/`, and the services for development are in `infra/local/`. [Deployment](../deployment.md) describes the steps.

1. One `Dockerfile` builds two images: `api`, and `web` with Caddy and the web app. Packages come from the lockfile, and the final images contain no development tools, settings or passwords.
2. Images hold nothing that belongs to one environment. The same image runs in a test environment and in production, with different settings. This also keeps ECS and other platforms possible.
3. Images are named after the commit, so an earlier version can be started again.
4. Only Caddy can be reached from the internet. It replaces the `X-Forwarded-For` header sent by visitors, so `TRUSTED_PROXY_COUNT` is 1.
5. `scripts/deploy.sh` saves the database and applies migrations before it replaces the running version. Compose alone would stop the old version first, and a failed migration would take the site down.
6. Caddy sends security headers for the web app, including a policy that only allows scripts from the site itself. Zod's code generation is switched off in `apps/web/src/app/zod-config.ts` for that reason.

## Consequences

- An update interrupts the site for a few seconds.
- If the server fails, the site is down until someone sets up another one from a backup. Data entered since that backup is lost.
- Migrations have to work with the version that is still running.
- Deploying is a manual step. It can be automated once the repository has a remote.
