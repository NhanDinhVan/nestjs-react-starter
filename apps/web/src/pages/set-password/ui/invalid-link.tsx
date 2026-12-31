import { Link } from '@tanstack/react-router';

import { CenteredPage } from '@shared/ui';

export function InvalidLink() {
  return (
    <CenteredPage title="This link does not work">
      <p>It has expired or was already used.</p>
      <Link to="/forgot-password" className="underline">
        Request a new link
      </Link>
    </CenteredPage>
  );
}
