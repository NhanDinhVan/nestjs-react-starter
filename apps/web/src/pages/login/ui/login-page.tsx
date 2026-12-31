import { Link } from '@tanstack/react-router';

import { CenteredPage } from '@shared/ui';
import { LoginForm } from './login-form';

export function LoginPage() {
  return (
    <CenteredPage title="Log in">
      <LoginForm />
      <div className="flex justify-between text-sm">
        <Link to="/forgot-password" className="underline">
          Forgot your password?
        </Link>
        <Link to="/register" className="underline">
          Create an account
        </Link>
      </div>
    </CenteredPage>
  );
}
