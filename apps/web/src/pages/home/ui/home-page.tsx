import { useCurrentUser } from '@entities/user';
import { useLogout } from '@pages/home/api/logout';
import { convertErrorToMessage } from '@shared/api';
import { Button, CenteredPage, FormError } from '@shared/ui';

export function HomePage() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <CenteredPage title="Source Base">
      <p>Logged in as {user?.email}</p>
      {logout.error && <FormError message={convertErrorToMessage(logout.error)} />}
      <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>
        Log out
      </Button>
    </CenteredPage>
  );
}
