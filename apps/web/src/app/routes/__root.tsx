import { createRootRoute, Link, Outlet } from '@tanstack/react-router';

import { useCurrentUser } from '@entities/user';
import { Button, CenteredPage } from '@shared/ui';

export const Route = createRootRoute({
  component: Root,
  notFoundComponent: NotFound,
});

/** Waits until it is known who is logged in, so the routes below can rely on it. */
function Root() {
  const { isPending, isLoadingError, isFetching, refetch } = useCurrentUser();

  if (isPending) {
    return <p className="p-6 text-muted-foreground">Loading…</p>;
  }

  if (isLoadingError) {
    return (
      <CenteredPage title="Something went wrong">
        <p role="alert">Could not load your account.</p>
        <Button disabled={isFetching} onClick={() => refetch()}>
          Try again
        </Button>
      </CenteredPage>
    );
  }

  return <Outlet />;
}

function NotFound() {
  return (
    <CenteredPage title="Page not found">
      <Link to="/" className="underline">
        Go to the home page
      </Link>
    </CenteredPage>
  );
}
