import { Link } from '@tanstack/react-router';

import { RequestLinkForm } from '@features/request-link';
import { CenteredPage } from '@shared/ui';

export function RegisterPage() {
  return (
    <CenteredPage title="Create an account">
      <RequestLinkForm
        path="/auth/register"
        submitLabel="Continue"
        sentMessage="Open the link we sent you to finish registering."
      />
      <p className="text-sm">
        Already registered?{' '}
        <Link to="/login" className="underline">
          Log in
        </Link>
      </p>
    </CenteredPage>
  );
}
