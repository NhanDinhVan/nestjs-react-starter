import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';

import { type SetPasswordRequest, setPasswordRequestSchema } from '@base/contracts';
import type { useSetPassword } from '@pages/set-password/api/set-password';
import { convertErrorToMessage } from '@shared/api';
import { Button, FormError, PasswordField } from '@shared/ui';

interface SetPasswordFormProps {
  token: string;
  setPassword: ReturnType<typeof useSetPassword>;
}

export function SetPasswordForm({ token, setPassword }: SetPasswordFormProps) {
  const navigate = useNavigate();
  const { register, handleSubmit, formState } = useForm<SetPasswordRequest>({
    resolver: zodResolver(setPasswordRequestSchema),
    defaultValues: { token, password: '' },
  });

  const submit = handleSubmit((request) =>
    setPassword.mutate(request, { onSuccess: () => navigate({ to: '/', replace: true }) }),
  );

  return (
    <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
      <PasswordField
        label="New password"
        autoComplete="new-password"
        error={formState.errors.password?.message}
        {...register('password')}
      />
      <p className="text-sm text-muted-foreground">
        At least 12 characters. A sentence you remember works well.
      </p>
      {setPassword.error && <FormError message={convertErrorToMessage(setPassword.error)} />}
      <Button type="submit" disabled={setPassword.isPending}>
        Save and log in
      </Button>
    </form>
  );
}
