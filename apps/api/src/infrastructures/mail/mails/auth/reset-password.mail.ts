import type { Mailable } from '@nestjs/mail';

/** For a User who asked to choose a new password. */
export class ResetPasswordMail implements Mailable<{ url: string }> {
  render({ url }: { url: string }) {
    return { subject: 'Reset your password', template: 'auth/reset-password', context: { url } };
  }
}
