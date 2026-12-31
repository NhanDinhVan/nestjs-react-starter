import { type ComponentProps, useState } from 'react';

import { Button } from './button';
import { TextField } from './text-field';

export function PasswordField(props: Omit<ComponentProps<typeof TextField>, 'type' | 'action'>) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      action={
        <Button variant="ghost" size="xs" onClick={() => setIsVisible(!isVisible)}>
          {isVisible ? 'Hide password' : 'Show password'}
        </Button>
      }
    />
  );
}
