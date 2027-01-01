---
name: api-code
description: Writes and reviews NestJS code the way this repository does it - where files go, naming, thin controllers, services, shared Zod schemas, constants and enums, errors, settings, emails, queues and API tests. Use when adding, changing, refactoring or reviewing anything in apps/api or packages/contracts, such as an endpoint, module, service, guard, background job, environment variable or API test.
---

# API code

Keep it small and in its place: a module has a controller, a service and a module file, and a value stays where it is used until something else needs it.

## Where code goes

| What you write                                     | Where                                                             |
| -------------------------------------------------- | ----------------------------------------------------------------- |
| Routes, business logic                             | `modules/<module>/<module>.{controller,service,module}.ts`        |
| Request and response shapes the web app uses too   | `packages/contracts/src/schemas/<name>.schema.ts`                 |
| A shape only the API uses, in several files        | `commons/interfaces/<module>.interface.ts`                        |
| A table                                            | `database/entities/<module>/`, with the `database-change` skill   |
| A constant several files use, or a setting to tune | `commons/constants/<module>.constant.ts`                          |
| Names that code compares, or a list that will grow | `commons/enums/<module>.enum.ts`                                  |
| An error message                                   | `ERROR_MESSAGES` in `commons/constants/error.constant.ts`         |
| An error the web app reacts to                     | `ERROR_CODE` in `packages/contracts/src/enums/error-code.enum.ts` |
| A guard, filter, store or strategy                 | `commons/<kind>/<module>-<name>.<kind>.ts`                        |
| A technical service, such as mail or storage       | `infrastructures/<what it does>/`, named `storage`, not `s3`      |
| An email                                           | `infrastructures/mail/{mails,templates}/<module>/`                |
| An environment variable                            | `configs/env.ts`                                                  |
| A test through HTTP                                | `test/e2e/<module>/<topic>.spec.ts`, helpers in `test/helpers/`   |

Paths without a package start in `apps/api/src/` or `apps/api/`.

- `commons/<kind>/` has files only, no subfolders. Technical topics (database, health, mail) share the `app` file, such as `app.constant.ts`.
- A module that manages a resource is plural (`notes`), one that provides a capability is singular (`auth`).
- `modules/` may use `infrastructures/` and `commons/`, never the other way round.
- A module reads another module's data through the service that module exports, not through its table.

## Controller

One line per route: pass the request on, return the result.

```ts
// WRONG: the controller converts and decides
@Get(':id')
async getNote(@CurrentUser() user: User, @Param('id') id: string) {
  const note = await this.notesService.findNote(id);

  if (note.userId !== user.id) throw new ForbiddenException();

  return { id: note.id, createdAt: note.createdAt.toISOString() };
}
```

```ts
// RIGHT
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  createNote(
    @CurrentUser() user: User,
    @Body({ schema: createNoteRequestSchema }) request: CreateNoteRequest,
  ): Promise<NoteResponse> {
    return this.notesService.createNote(user.id, request);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteNote(
    @CurrentUser() user: User,
    @Param('id', { schema: z.uuid() }) id: string,
  ): Promise<void> {
    return this.notesService.deleteNote(user.id, id);
  }
}
```

- Every route needs a logged-in User. Mark the exceptions with `@Public()`, and only those.
- Validate every body, parameter and query with `schema`. Without it, nothing is checked.
- Write the return type, and the status as `HttpStatus.NO_CONTENT`, not `204`.

## Service

Public methods read as a list of steps, with blank lines between them. Details go into private methods below.

```ts
// WRONG: one block, everything in place
async login({ email, password }: LoginRequest) {
  const user = await this.usersService.findUserWithPasswordHash(email);
  const isCorrect = await this.passwordHasher.verify(password, user?.passwordHash ?? undefined);
  if (!user || !isCorrect) throw new UnauthorizedException('Wrong email or password');
  await this.signInService.signIn(user.id, { method: 'password' });
  return { id: user.id, email: user.email, createdAt: user.createdAt.toISOString() };
}
```

```ts
// RIGHT
async login({ email, password }: LoginRequest): Promise<UserResponse> {
  const user = await this.verifyCredentials(email, password);

  await this.signInService.signIn(user.id, { method: 'password' });

  return this.usersService.convertUserToUserResponse(user);
}
```

- Use TypeORM's `Repository` directly. Write a repository class only when a query is reused, or is long enough to hide the logic.
- Put the owner in the query, so another User's row looks the same as one that does not exist:

  ```ts
  async deleteNote(userId: string, id: string): Promise<void> {
    const { affected } = await this.noteRepository.delete({ id, userId });

    if (!affected) {
      throw new NotFoundException(ERROR_MESSAGES.NOTE_NOT_FOUND);
    }
  }
  ```

- Return exactly the fields of the response. The API sends whatever you return, so a whole entity would leak columns.

## Extract only what needs it

Count the uses before you move anything. One use: it stays.

```ts
// WRONG: constants for values with one use
@Post(AUTH_ROUTES.LOGIN)
subject: AUTH_MAILS.RESET_PASSWORD.subject,
z.string().min(PASSWORD_MIN_LENGTH)

// RIGHT: the route in its controller, the subject in its email, the limit in its schema
@Post('login')
subject: 'Reset your password',
z.string().min(12, 'Use at least 12 characters')
```

These do move to `commons/`, also with few uses:

```ts
// A setting people look for in one place
export const SESSION_IDLE_TTL = '7d';

// Names that code compares, or that will grow
export enum QUEUE_NAME {
  MAIL = 'mail',
}
```

So no bare `'mail'` in two files, and no number whose meaning a reader has to guess. An interface or exception class with one use stays in its file.

## Convert only when data changes

```ts
// WRONG: copies fields into the same shape
convertUserToPasswordResetAccount(user: User): PasswordResetAccount {
  return { id: user.id, email: user.email, passwordHash: user.passwordHash };
}

// RIGHT: a User already fits PasswordResetAccount, so return the User

// RIGHT: a date becomes text and private columns stay out
convertNoteToNoteResponse(note: Note): NoteResponse {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    createdAt: note.createdAt.toISOString(),
  };
}
```

## Names

| Kind                                     | Pattern                                    | Example                                        |
| ---------------------------------------- | ------------------------------------------ | ---------------------------------------------- |
| Turns one thing into another             | `convert<X>To<Y>`                          | `convertNoteToNoteResponse`                    |
| Joins several things                     | `combine<X>To<Y>`                          | `combineNotesToSummary`                        |
| Creates something from settings          | `build<X>`                                 | `buildMailOptions`                             |
| Schema of what a client sends, its type  | `<action>RequestSchema`, `<Action>Request` | `createNoteRequestSchema`, `CreateNoteRequest` |
| Schema of what the API returns, its type | `<thing>ResponseSchema`, `<Thing>Response` | `noteResponseSchema`, `NoteResponse`           |
| Schema of one shared field               | `<field>Schema`                            | `emailSchema`                                  |
| Constant, enum, enum member              | `UPPER_CASE`                               | `QUEUE_NAME.MAIL`                              |

Write `request` and `response`, never `input`, `dto` or `payload` for these shapes. Derive each type with `z.infer`, also for a list (`noteListResponseSchema`, `NoteListResponse`), and give every limit a message a person understands, because the form shows it.

- A number both apps need, such as `NOTE_LIMIT`, goes next to the schema it belongs to. Build messages from it, and import it in tests: `` `You can keep at most ${NOTE_LIMIT} notes` ``.
- A schema with one use stays there, such as `z.uuid()` for an id in the controller.
- An empty form field arrives as `''`. Store an optional text as `null`, so that "no text" has one meaning in the database.

## Comments

Write one only for a reason the code cannot show. Delete the rest, and headings that divide a file.

```ts
// WRONG
/** Deletes a note. */
// ---------- Helpers ----------

// RIGHT: takes away a surprise
// Jobs contain links that let their holder choose a password, so none are kept.
removeOnComplete: true,
```

## Imports

- `./` for the same folder or below, an alias for the rest: `@commons/`, `@configs`, `@database/`, `@infrastructures/`, `@modules/`, `@src/`, `@base/contracts`. ESLint rejects `../`.
- From a folder that holds only files, import the folder: `@commons/constants`, `@database/entities/notes`. Give such a folder an `index.ts`. A folder with subfolders has none, and neither has a module.
- To one file, add `.js`: `@modules/users/users.service.js`.

## Errors

Throw NestJS exceptions with a message from `ERROR_MESSAGES`. Add an `errorCode` only when the web app must act on that error:

```ts
throw new BadRequestException(ERROR_MESSAGES.INVALID_LINK, {
  errorCode: ERROR_CODE.INVALID_LINK,
});
```

Never say whether an email address is registered, neither in an answer nor through a status or an obvious delay.

## Settings

Add the variable to the schema in `configs/env.ts` and to `apps/api/.env.example`, and use it as `configs.MY_SETTING`. For a server, also pass it on in `infra/production/docker-compose.yml`. If tests need a value, set it in `apps/api/vitest.config.ts`.

```ts
// WRONG
inject: [ConfigService],
useFactory: (config: ConfigService) => ({ connection: { url: config.get('REDIS_URL') } }),

// RIGHT
connection: { url: configs.REDIS_URL },
```

## Emails and slow work

- Send an email with `MailService.send(MailClass, { to, data })`. It goes through a queue and is tried again by itself.
- For a new email, add the class in `mails/<module>/` with its subject inside, and the HTML in `templates/<module>/`. For a module's first email, also add its folder to `MAILS` in `mail.processor.ts`.
- For other slow work, copy the mail queue: a name in `QUEUE_NAME`, a service that adds jobs, a processor that runs them, and `BullModule.registerQueue()` in their module. A job can run twice, so make that harmless.

## Tests

Test through HTTP, against the real database. Write a unit test only for complex logic, in a `.spec.ts` next to its file.

```ts
describe('Notes', () => {
  let app: TestApp;
  let owner: string;
  let stranger: string;

  beforeAll(async () => {
    app = await createTestApp();
    owner = await registerUser(app, createEmail());
    stranger = await registerUser(app, createEmail());
  });

  afterAll(async () => {
    await app.close();
  });

  const listNotes = (cookie: string) =>
    request(app.getHttpServer()).get('/api/notes').set('Cookie', cookie);

  it('refuses visitors who are not logged in', async () => {
    await listNotes('').expect(HttpStatus.UNAUTHORIZED);
  });

  it('shows a note to its owner only', async () => {
    const { body: note } = await createNote(owner).expect(HttpStatus.CREATED);

    expect((await listNotes(owner)).body).toEqual([note]);
    expect((await listNotes(stranger)).body).toEqual([]);
  });
});
```

- `registerUser` returns the Session cookie. Use a new address from `createEmail()` in every test, because test files share one database.
- Name a test after what a User can or cannot do.
- To run one file: `pnpm --filter @base/api exec vitest run test/e2e/notes/notes.spec.ts`.

## Before you say it is done

Run `pnpm format`, `pnpm lint`, `pnpm typecheck` and `pnpm test`. Then answer these for every file you changed:

- [ ] Does each controller method do nothing but call one service method?
- [ ] Does every query for a User's data filter by that User, and does a test try it as another User?
- [ ] Does every constant, interface and helper you extracted have more than one use, or a reason from the list above?
- [ ] Does every `convert` function really change the data?
- [ ] Would anything be lost if you deleted each comment? If not, delete it.
- [ ] Does every name follow the table?
- [ ] Is every file in the folder of its module, and is each folder still one kind of thing?
- [ ] Can you read each public method from top to bottom without jumping?
