import { createFileRoute, Navigate, Outlet } from '@tanstack/react-router';

import { useCurrentUser } from '@entities/user';

export const Route = createFileRoute('/_authenticated')({
  component: AuthenticatedRoutes,
});

function AuthenticatedRoutes() {
  const { data: user } = useCurrentUser();

  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
