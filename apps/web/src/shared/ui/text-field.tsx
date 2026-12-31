import { type ComponentProps, type ReactNode, useId } from 'react';

import { Input } from './input';
import { Label } from './label';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  error?: string;

  action?: ReactNode;
}

export function TextField({ label, error, action, ...inputProps }: TextFieldProps) {
  const inputId = useId();
  const errorId = useId();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={inputId}>{label}</Label>
        {action}
      </div>
      <Input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={error && errorId}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
