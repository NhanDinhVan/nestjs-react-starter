---
name: web-code
description: Writes and reviews React code the way this repository does it - Feature-Sliced Design layers, TanStack Router routes, TanStack Query hooks, forms with shared Zod schemas, shadcn/ui components and Playwright tests. Use when adding, changing, refactoring or reviewing anything in apps/web, such as a page, route, form, data loading, error message, shared component or browser test.
---

# Web code

Start in the page. Move code to a lower layer only when a second page needs it.

## Where code goes

Paths start in `apps/web/src/`.

| What you write                           | Where                                                   |
| ---------------------------------------- | ------------------------------------------------------- |
| An address, and who may see it           | `app/routes/`, which only connects an address to a page |
| A screen and its parts                   | `pages/<page>/ui/`                                      |
| Loading and sending data for one page    | `pages/<page>/api/`                                     |
| State or logic for one page              | `pages/<page>/model/`                                   |
| An action that a second page needs       | `features/<action>/`, such as `request-link`            |
| Business data that a second page needs   | `entities/<thing>/`, such as `user`                     |
| A component without business meaning     | `shared/ui/`                                            |
| The API client                           | `shared/api/`                                           |
| A form's rules and the types of API data | `packages/contracts`, with the `api-code` skill         |

- A layer imports only from layers below it: `app`, `pages`, `features`, `entities`, `shared`. Two pages never import each other, nor do two features or two entities. Steiger checks this.
- Each page, feature, entity and folder in `shared/` has an `index.ts` that names what others may use:

  ```ts
  // pages/notes/index.ts
  export { NotesPage } from './ui/notes-page';
  ```

- Files are in `kebab-case`, components in `PascalCase`, one component per file.
- Import with `./` for the same folder or below and an alias for the rest, without a file extension. This also goes for files of one page: `@pages/notes/api/notes`. ESLint rejects `../`.

## Route

```tsx
// app/routes/_authenticated/notes.tsx
export const Route = createFileRoute('/_authenticated/notes')({
  component: NotesPage,
});
```

- `_authenticated/` needs a User, `_guest/` is for visitors who are not logged in, and a file next to them is open to everyone.
- This only decides what to show. The API decides who gets data.
- Validate search parameters with `validateSearch` and a Zod schema, and pass them to the page as props.
- TanStack Router ships instructions that match the installed version. Read the one you need before you use a part of the router this app does not use yet, such as loaders or blocking navigation:

  ```bash
  find node_modules/.pnpm -path '*/@tanstack/*/skills/*' -name SKILL.md
  ```

  Where they differ from this file, this file wins: data is loaded with TanStack Query in the page, not in a route loader.

- `routeTree.gen.ts` writes itself when you run `pnpm dev` or `pnpm build`. Commit it, and never edit it. Build before you type-check a new route.

## Data

Every request goes through `shared/api`, which checks the answer against a schema from `@base/contracts`. Wrap each one in a hook.

```tsx
// WRONG: no check, no cache, and an error nobody sees
useEffect(() => {
  fetch('/api/notes')
    .then((response) => response.json())
    .then(setNotes);
}, []);
```

```ts
// RIGHT: pages/notes/api/notes.ts
const NOTES_KEY = 'notes';

export function useNotes() {
  return useQuery({
    queryKey: [NOTES_KEY],
    queryFn: () => fetchFromApi('/notes', noteListResponseSchema),
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: CreateNoteRequest) => postToApi('/notes', noteResponseSchema, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [NOTES_KEY] }),
  });
}
```

- Paths leave out `/api`. An answer without a body uses `noContentSchema`.
- The client has `fetchFromApi` and `postToApi`. When you need another method, add a function next to them in `shared/api/api-client.ts`, built on `requestApi`.
- Keep data from the API in TanStack Query. Do not copy it into `useState`.
- After login or logout, call `useSetCurrentUser()`. It also removes what was loaded for the previous User.

## Page

Show all four states: loading, failed, empty and filled.

```tsx
export function NotesPage() {
  const notes = useNotes();

  return (
    <CenteredPage title="Notes">
      <NoteForm />
      {notes.isPending && <p className="text-muted-foreground">Loading…</p>}
      {notes.error && <FormError message={convertErrorToMessage(notes.error)} />}
      {notes.data?.length === 0 && <p>You have no notes yet.</p>}
      <ul className="flex flex-col gap-2">
        {notes.data?.map((note) => (
          <li key={note.id}>{note.title}</li>
        ))}
      </ul>
    </CenteredPage>
  );
}
```

## Form

React Hook Form with the request schema from `@base/contracts`, so the form and the API refuse the same input with the same words.

```tsx
// WRONG: a second set of rules
useForm({ resolver: zodResolver(z.object({ title: z.string().min(1) })) });
```

```tsx
// RIGHT
export function NoteForm() {
  const createNote = useCreateNote();
  const { register, handleSubmit, formState, reset } = useForm<CreateNoteRequest>({
    resolver: zodResolver(createNoteRequestSchema),
    defaultValues: { title: '', content: null },
  });

  const submit = handleSubmit((request) =>
    createNote.mutate(request, { onSuccess: () => reset() }),
  );

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
      <TextField label="Title" error={formState.errors.title?.message} {...register('title')} />
      {createNote.error && <FormError message={convertErrorToMessage(createNote.error)} />}
      <Button type="submit" disabled={createNote.isPending}>
        Add note
      </Button>
    </form>
  );
}
```

## Errors

A failed request throws an `ApiError`. Decide by its `code`, never by its text:

```ts
// WRONG
if (error.message.includes('expired')) { ... }

// RIGHT
if (error instanceof ApiError && error.code === ERROR_CODE.INVALID_LINK) { ... }
```

Show `convertErrorToMessage(error)`. To give a code its own sentence, add it to `ERROR_MESSAGES` in `shared/api/error-message.ts`.

## Components and style

- Look in `shared/ui` first: `Button`, `CenteredPage`, `FormError`, `PasswordField`, `TextField`.
- A new basic component comes from shadcn/ui, is copied into `shared/ui/` and exported from its `index.ts`. Add only what you use now.
- Style with Tailwind classes and the theme's names (`text-muted-foreground`, `text-destructive`), not with fixed colours.
- Use real elements and labels: a `button` to act, a `Link` to go somewhere, a label on every field. The tests find elements by them.
- A button that repeats in a list says what it acts on: ``aria-label={`Delete ${note.title}`}``. A screen reader otherwise reads "Delete, Delete, Delete".
- Props get an interface named after the component, `NoteFormProps`. A single simple prop can be typed in place.

Extracting, naming and commenting follow the same rules as in the API:

- A text, class list or helper with one use stays in its component. A constant in its own file needs several users.
- `convertErrorToMessage`, `useCreateNote`: a name says what goes in and what comes out.
- Comment only a reason the code cannot show, such as a race between two requests.
- Blank lines separate the steps, and a component whose markup no longer fits on a screen is split.

## Browser tests

One test for the main flow of a feature, in `apps/web/test/e2e/<area>/`. Everything that needs no browser belongs in the API tests.

```ts
import { expectLoggedInAs, logIn, registerUser } from '@test/helpers/auth';
import { expect, test } from '@test/helpers/test';

test('keeps a new note after a reload', async ({ page }) => {
  const email = await registerUser();

  await logIn(page, email);
  await expectLoggedInAs(page, email);

  await page.goto('/notes');
  await page.getByLabel('Title').fill('Groceries');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(page.getByText('Groceries')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Groceries')).toBeVisible();
});
```

- Import `test` from `@test/helpers/test`, not from Playwright. It gives each test its own address, so tests do not use up each other's rate limits.
- Wait for the logged-in page before you open another one, or the login request is cut off.
- Find elements by label, role or text, and wait with `expect(...)`, never for a number of seconds.

## Before you say it is done

Run `pnpm format`, `pnpm build`, `pnpm lint`, `pnpm typecheck` and `pnpm test:e2e`. Then answer these for every file you changed:

- [ ] Is anything in `features`, `entities` or `shared` used by one page only? Move it into that page.
- [ ] Does every request go through `shared/api` with a schema from `@base/contracts`?
- [ ] Does the page show loading, failed, empty and filled?
- [ ] Does the form use the contract's schema, and do its errors appear next to the field?
- [ ] Does any code decide by the text of an error?
- [ ] Would anything be lost if you deleted each comment? If not, delete it.
- [ ] Can you use the page with only the keyboard?
