import { Link } from '@tanstack/react-router';

import { RequestLinkForm } from '@features/request-link';
import { CenteredPage } from '@shared/ui';

export function ForgotPasswordPage() {
  return (
    <CenteredPage title="Choose a new password">
      <RequestLinkForm
        path="/auth/forgot-password"
        submitLabel="Send link"
        sentMessage="If this address is registered, we sent it a link to choose a new password."
      />
      <Link to="/login" className="text-sm underline">
        Back to log in
      </Link>
    </CenteredPage>
  );
}
