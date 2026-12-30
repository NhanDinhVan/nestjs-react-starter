import type { Mailable } from '@nestjs/mail';

/** For a User whose address was entered in the register form again. */
export class AlreadyRegisteredMail implements Mailable<{ url: string }> {
  render({ url }: { url: string }) {
    return {
      subject: 'You are already registered',
      template: 'auth/already-registered',
      context: { url },
    };
  }
}
