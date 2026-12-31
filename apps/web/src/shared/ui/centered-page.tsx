import type { ReactNode } from 'react';

interface CenteredPageProps {
  title: string;
  children: ReactNode;
}

export function CenteredPage({ title, children }: CenteredPageProps) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children}
    </main>
  );
}
