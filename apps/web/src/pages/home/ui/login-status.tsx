import { useCurrentUser } from '@pages/home/api/current-user';
import { Button } from '@shared/ui';

export function LoginStatus() {
  const { data: user, isPending, isError, isFetching, refetch } = useCurrentUser();

  if (isPending) {
    return <p className="text-muted-foreground">Loading…</p>;
  }

  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-destructive">
          Could not load your account.
        </p>
        <Button disabled={isFetching} onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return <p>{user ? `Logged in as ${user.email}` : 'Not logged in'}</p>;
}
