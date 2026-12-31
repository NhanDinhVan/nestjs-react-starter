import { Button } from '@shared/ui';

interface LinkSentProps {
  email: string;
  message: string;
  onChangeEmail: () => void;
}

export function LinkSent({ email, message, onChangeEmail }: LinkSentProps) {
  return (
    <div role="status" className="flex flex-col items-start gap-4">
      <p>
        Check your email: <strong>{email}</strong>
      </p>
      <p>{message}</p>
      <p className="text-sm text-muted-foreground">
        The link works once, for 1 hour. If nothing arrives, look in your spam folder.
      </p>
      <Button variant="outline" onClick={onChangeEmail}>
        Use another address
      </Button>
    </div>
  );
}
