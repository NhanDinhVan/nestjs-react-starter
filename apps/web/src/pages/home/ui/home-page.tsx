import { LoginStatus } from './login-status';

export function HomePage() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Source Base</h1>
      <LoginStatus />
    </main>
  );
}
