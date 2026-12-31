# ADR-0005: Redis for rate limits and queued work

- Status: Accepted
- Date: 2026-12-31

## Context

Two parts of the API kept their state in memory:

- **Rate limits.** The counters of login attempts and emails started again whenever the API restarted, and several API servers would each have counted on their own.
- **Emails.** A failed email was tried again for a few seconds only. It was lost if the mail service was down for longer, or if the API stopped in between.

## Options considered

1. **Keep both in memory.** Nothing extra to run, with the losses above.
2. **PostgreSQL tables.** No extra service, but we would write and maintain the counting and the queue ourselves.
3. **Redis with BullMQ.** Redis suits short-lived counters, and BullMQ is a proven queue with an official NestJS package. The price is one more service to run.

## Decision

Use Redis for these two tasks.

1. `infrastructures/redis/` holds the connection. It is named after the product, unlike other infrastructure folders, because several tasks share it.
2. **Rate limits** are counted by `AuthLimitStore`, a storage for `@nestjs/throttler`. It is our own code because the available package did not support NestJS 12. A script counts and records each attempt in one step, so simultaneous attempts cannot slip through.
3. **Emails** go through a BullMQ queue. Call `MailService.send()`; `MailProcessor` does the sending, inside the API process. An email is tried 5 times within 15 minutes. The waits double each time and are shortened at random, so many failed emails do not return at the same moment. An error that cannot go away, such as an unknown address, ends the attempts at once.
4. Follow the example of the mail queue for other slow work: a name in the `QUEUE_NAME` enum, a service that adds jobs, a processor that runs them, and `BullModule.registerQueue()` in their module.
5. Sessions stay in PostgreSQL ([ADR-0003](0003-authentication.md)). Copying them to Redis would save well under a millisecond per request, and a missed deletion would keep a stolen Session alive.
6. There is no cache yet. Add one when something is measurably slow.
7. Each environment has its own Redis database: 0 for development, 1 for the API tests and 2 for the browser tests. The script that clears test data refuses to clear database 0.

## Consequences

- The API needs Redis to start. While Redis is down, logging in, registering and asking for a link fail with status 503, because skipping the limits would let anyone guess passwords freely. Users who are already logged in are not affected.
- Queued emails contain links that let their holder choose a password. Jobs are deleted once they are sent or given up, but traces stay in the files of Redis until it rewrites them. The links expire after 1 hour. Never expose Redis to the internet, and treat its files as confidential.
- An email can arrive twice if the API stops right after sending it.
- When all attempts fail, the email is gone and only the log mentions it. The User has to ask again.
