import type { Mailable } from '@nestjs/mail';

/** For a Pending user: the link leads to choosing the first password. */
export class FinishRegistrationMail implements Mailable<{ url: string }> {
  render({ url }: { url: string }) {
    return {
      subject: 'Finish registering',
      template: 'auth/finish-registration',
      context: { url },
    };
  }
}
