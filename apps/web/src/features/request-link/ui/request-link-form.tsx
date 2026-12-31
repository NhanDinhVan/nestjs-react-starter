import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { type RegisterRequest, registerRequestSchema } from '@base/contracts';
import { type RequestLinkPath, useRequestLink } from '@features/request-link/api/request-link';
import { convertErrorToMessage } from '@shared/api';
import { Button, FormError, TextField } from '@shared/ui';
import { LinkSent } from './link-sent';

interface RequestLinkFormProps {
  path: RequestLinkPath;
  submitLabel: string;
  sentMessage: string;
}

export function RequestLinkForm({ path, submitLabel, sentMessage }: RequestLinkFormProps) {
  const requestLink = useRequestLink(path);
  const { register, handleSubmit, formState } = useForm<RegisterRequest>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { email: '' },
  });

  if (requestLink.isSuccess) {
    return (
      <LinkSent
        email={requestLink.variables.email}
        message={sentMessage}
        onChangeEmail={requestLink.reset}
      />
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((request) => requestLink.mutate(request))}
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={formState.errors.email?.message}
        {...register('email')}
      />
      {requestLink.error && <FormError message={convertErrorToMessage(requestLink.error)} />}
      <Button type="submit" disabled={requestLink.isPending}>
        {submitLabel}
      </Button>
    </form>
  );
}
