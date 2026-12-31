import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';

import { useCurrentUser } from '@entities/user';

export const Route = createFileRoute('/_guest')({
  component: GuestRoutes,
});

function GuestRoutes() {
  const { data: user } = useCurrentUser();

  return user ? <Navigate to="/" replace /> : <Outlet />;
}
