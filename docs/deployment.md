# Deployment

How to run the application on a server you rent, and what to do when something goes wrong. [ADR-0006](adr/0006-deployment.md) explains why it works this way.

```
Internet ──► Caddy (ports 80 and 443)
               ├── /      web app
               └── /api   API ──┬── PostgreSQL
                                └── Redis
```

Every environment, such as a test environment and production, has its own server, its own `infra/production/.env` and its own data. They all run the same images.

Everything for the server is in `infra/production/`. Run the commands below in that folder, unless they say otherwise.

## First deployment

You need:

- A Linux server with at least 2 GB of memory. Building the images needs more than running them, so add swap space if a build is stopped for lack of memory.
- A domain whose DNS record points to the server.
- An account at a mail service that offers SMTP, such as Amazon SES or Resend.

On the server:

1. Install [Docker Engine](https://docs.docker.com/engine/install/), which includes Compose, and Git. Add your user to the `docker` group.
2. Open ports 22, 80 and 443 in the firewall of your provider. Docker bypasses firewalls on the server itself, such as `ufw`, so do not rely on those.
3. Get the code with `git clone`. Without GitHub, see [Sending code directly to the server](#sending-code-directly-to-the-server).
4. Go to `infra/production/`, create the settings and fill them in. The file explains each one.

   ```bash
   cd infra/production
   cp .env.example .env
   chmod 600 .env
   ```

5. Start everything. Caddy gets the HTTPS certificate by itself, which can take a minute.

   ```bash
   scripts/deploy.sh
   ```

6. Open the domain and register, to check that emails arrive.
7. Set up [backups](#backups).

Keep a copy of `.env` in a password manager. `POSTGRES_PASSWORD` only takes effect when the database is created; changing it later in the file locks the API out.

## Updating

```bash
git pull
scripts/deploy.sh
```

The script builds the images, saves the database, applies migrations and then replaces the API and the web app. The site is unavailable for a few seconds. If a migration fails, the old version keeps running.

A migration runs while the old version is still in use, so it must not remove anything that version needs. To remove a column, first deploy a version that no longer uses it, then remove it in the next one.

## Going back to an earlier version

Name the commit. It has to be a version that was built on this server before; `docker images source-base-api` lists them.

```bash
scripts/deploy.sh 39f493e
```

This changes the code, not the database: migrations are not undone. If a migration damaged data, restore a backup as well.

## Backups

`scripts/backup.sh` saves the database to `backups/` and keeps 14 days. `deploy.sh` calls it before every migration. To run it every night, open the schedule with `crontab -e` and add this line with your own path:

```
0 3 * * * /home/me/app/infra/production/scripts/backup.sh >> /home/me/backup.log 2>&1
```

The time is that of the server, usually UTC.

**Copy the backups to another place.** On the same server they do not help when its disk fails. For example, from your own computer:

```bash
rsync -a me@example.com:app/infra/production/backups/ ~/backups/
```

Backups contain personal data and password hashes, so keep the copies private too. Once people depend on the application, use a service that warns you when a nightly backup did not happen, such as Healthchecks.

Redis is not saved. It holds rate limits and emails that are waiting to be sent.

## Restoring a backup

```bash
scripts/restore.sh backups/2027-03-03-030000-39f493e.dump
```

The script asks for the domain, saves the current data, and replaces it. The API is stopped meanwhile. Everything entered after the backup is lost. A damaged file changes nothing.

The last part of the file name is the version that was running. What to do next depends on why you restored:

- **The new version damaged data:** go back to the version in the file name with `scripts/deploy.sh 39f493e`.
- **The data was lost in another way:** run `scripts/deploy.sh`, which applies the migrations the backup does not have yet.

To move to a new server, follow [First deployment](#first-deployment), copy a backup there and restore it.

Try a restore now and then on a test environment. A backup that was never restored is only a hope.

## A test environment

Use the same steps on a second server, with another domain. In `.env`, turn on the lines for Mailpit, so no email reaches a real person. Mailpit is not open to the internet. Reach it through SSH and open http://localhost:18025:

```bash
ssh -L 18025:localhost:8025 me@dev.example.com
```

`NODE_ENV` stays `production` here as well. It means "run the built app", not the name of the environment.

## When something is wrong

| Question                    | Command                                                     |
| --------------------------- | ----------------------------------------------------------- |
| What is running?            | `docker compose ps --all`                                   |
| What does the API say?      | `docker compose logs --tail 100 api`                        |
| Why did a migration fail?   | Read the output of `deploy.sh`                              |
| Can the API reach its data? | Open `/api/health/ready`, which checks PostgreSQL and Redis |
| Is the disk full?           | `df -h`, then `docker image prune -a --filter until=720h`   |

- **The browser warns about the certificate.** Check that the DNS record points to this server and that ports 80 and 443 are open, then read `docker compose logs web`.
- **Emails do not arrive.** Read `docker compose logs api`. Some providers block outgoing mail ports until you ask them to open them.
- **Everyone is told to wait after too many attempts.** Something else, such as a CDN, stands in front of Caddy and all visitors share its address. Tell Caddy to trust it with `trusted_proxies`, and adjust `TRUSTED_PROXY_COUNT`.

The prune command deletes images that no container uses and that are older than 30 days. You cannot go back to those versions without building them again.

## Sending code directly to the server

Git can push over SSH without GitHub. Once, on the server:

```bash
git init --bare --initial-branch main ~/app.git
```

On your computer, then again for every update:

```bash
git remote add server me@example.com:app.git
git push server main
```

On the server, run `git clone ~/app.git app` the first time and `git pull` afterwards.

## Running on AWS ECS instead

The two images work there without changes. The files in `infra/production/` do not, because AWS provides what stands around the images:

| Here                       | On AWS                                                                        |
| -------------------------- | ----------------------------------------------------------------------------- |
| Caddy for HTTPS            | A load balancer with a certificate. Send `/api/*` to `api`, the rest to `web` |
| `SITE_ADDRESS`             | Leave it out: `web` then serves plain HTTP on port 80                         |
| PostgreSQL and its backups | RDS                                                                           |
| Redis                      | ElastiCache                                                                   |
| `.env`                     | Secrets Manager. The API needs the variables of `apps/api/.env.example`       |
| The `migrate` service      | A task that runs the same command once before each update                     |

`TRUSTED_PROXY_COUNT` is 1 behind a load balancer, and 2 with CloudFront in front of it. This setup has not been tried yet.
