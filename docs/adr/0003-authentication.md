# ADR-0003: Sessions in PostgreSQL for authentication

- Status: Accepted
- Date: 2026-12-31

## Context

The web app needs registration, login and password reset by email. Projects built from this base start small, usually with one API server, and should still be secure without extra work. [Spec 0001](../specs/0001-auth.md) describes the behaviour; this record explains the choices behind it.

## Options considered

How the API recognises a logged-in User:

1. **Session**: the browser holds a random value in a cookie, and the server looks it up on every request. Logging out or resetting a password takes effect at once. The price is one database read per request.
2. **JWT**: the browser holds a signed token that the server can check without a lookup. A stolen token stays valid until it expires, unless the server keeps a list of revoked tokens, which brings the lookup back.

Where Sessions are kept:

1. **PostgreSQL**: already part of the stack, and a Session is deleted together with its User.
2. **Redis**: faster lookups, but one more service to run, secure and back up.

Who writes the security-sensitive code:

1. **`@nestjs/authentication`**: the official package. It creates and checks cookies, links and password hashes, and leaves tables and emails to the application.
2. **Our own code**: full control, with more room for mistakes that nobody notices.

## Decision

Use Sessions, kept in PostgreSQL, through `@nestjs/authentication`.

- The cookie and the links contain random values. The database only stores their hashes, so a leaked database does not let anyone log in.
- Every route requires a logged-in User unless it is marked `@Public()`. Forgetting the mark makes a route too strict, not too open.
- Registering starts with the email address. The password is chosen after opening the link, so nobody can prepare a password for someone else's address.
- Answers are the same for known and unknown addresses.
- Login attempts and emails are limited with `@nestjs/throttler`. The numbers are in `auth.constant.ts`, and the counters are kept in memory.

## Consequences

- No Redis is needed. The counters start again when the API restarts, and each API server counts on its own. Move them to shared storage before running several servers.
- `TRUSTED_PROXY_COUNT` must match the deployment. Too low, and all visitors share one limit. Too high, and visitors can fake their IP address and avoid the limits.
- A mobile app that cannot use cookies will need another way to send its Session.

Accepted weaknesses:

- Login attempts are limited for each pair of email and IP address, so an attacker with many IP addresses gets more attempts. A limit per email alone would let strangers lock a User out.
- Someone can use up the email limit of another person's address, who then waits up to an hour for a link.
- A login with the old password that finishes at the same moment as a password reset can leave its Session active.
