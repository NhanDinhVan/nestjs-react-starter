import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { type LoginRequest, loginRequestSchema } from '@base/contracts';
import { useLogin } from '@pages/login/api/login';
import { convertErrorToMessage } from '@shared/api';
import { Button, FormError, PasswordField, TextField } from '@shared/ui';

export function LoginForm() {
  const login = useLogin();
  const { register, handleSubmit, formState } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((request) => login.mutate(request))}
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register('email')}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        error={formState.errors.password?.message}
        {...register('password')}
      />
      {login.error && <FormError message={convertErrorToMessage(login.error)} />}
      <Button type="submit" disabled={login.isPending}>
        Log in
      </Button>
    </form>
  );
}
