import { ERROR_CODE } from '@base/contracts';
import { useSetPassword } from '@pages/set-password/api/set-password';
import { ApiError } from '@shared/api';
import { CenteredPage } from '@shared/ui';
import { InvalidLink } from './invalid-link';
import { SetPasswordForm } from './set-password-form';

export function SetPasswordPage({ token }: { token: string }) {
  const setPassword = useSetPassword();
  const { error } = setPassword;
  const isLinkRefused = error instanceof ApiError && error.code === ERROR_CODE.INVALID_LINK;

  if (!token || isLinkRefused) {
    return <InvalidLink />;
  }

  return (
    <CenteredPage title="Choose a password">
      <SetPasswordForm token={token} setPassword={setPassword} />
    </CenteredPage>
  );
}
