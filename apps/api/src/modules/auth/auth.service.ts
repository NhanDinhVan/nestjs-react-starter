import { AsyncLocalStorage } from 'node:async_hooks';

import { BadRequestException, Injectable, type Type, UnauthorizedException } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type PasswordResetAccount,
  type PasswordResetHandler,
  type PasswordResetLink,
  PasswordHasher,
  PasswordResetService,
  SignInService,
} from '@nestjs/authentication';
import type { Mailable } from '@nestjs/mail';

import {
  ERROR_CODE,
  type ForgotPasswordRequest,
  type LoginRequest,
  type RegisterRequest,
  type SetPasswordRequest,
  type UserResponse,
} from '@base/contracts';
import { ABANDONED_PENDING_USER_AGE, ERROR_MESSAGES } from '@commons/constants';
import { LINK_REQUEST_SOURCE } from '@commons/enums';
import type { LinkMailData } from '@commons/interfaces';
import { EmailTokenStore } from '@commons/stores';
import type { User } from '@database/entities/users';
import { MailService } from '@infrastructures/mail/mail.service.js';
import {
  AlreadyRegisteredMail,
  FinishRegistrationMail,
  ResetPasswordMail,
} from '@infrastructures/mail/mails/auth';
import { UsersService } from '@modules/users/users.service.js';

/**
 * Registering and resetting a password both send a link that lets its holder choose a password.
 * The authentication package creates and checks the link. It calls findUser(), send() and
 * updatePassword() itself, without saying which form asked, so linkRequestSource remembers that.
 */
@Injectable()
export class AuthService implements PasswordResetHandler {
  private readonly linkRequestSource = new AsyncLocalStorage<LINK_REQUEST_SOURCE>();

  constructor(
    private readonly passwordResetService: PasswordResetService,
    private readonly signInService: SignInService,
    private readonly passwordHasher: PasswordHasher,
    private readonly usersService: UsersService,
    private readonly emailTokenStore: EmailTokenStore,
    private readonly mailService: MailService,
    registry: AuthenticationRegistry,
  ) {
    registry.registerHandler('passwordReset', this);
  }

  register({ email }: RegisterRequest): void {
    this.requestLink(email, LINK_REQUEST_SOURCE.REGISTER);
  }

  forgotPassword({ email }: ForgotPasswordRequest): void {
    this.requestLink(email, LINK_REQUEST_SOURCE.FORGOT_PASSWORD);
  }

  async setPassword({ token, password }: SetPasswordRequest): Promise<UserResponse> {
    const result = await this.passwordResetService.reset(token, password, { signIn: true });

    if (!result) {
      throw new BadRequestException(ERROR_MESSAGES.INVALID_LINK, {
        errorCode: ERROR_CODE.INVALID_LINK,
      });
    }

    const user = await this.usersService.getUserById(result.userId);

    return this.usersService.convertUserToUserResponse(user);
  }

  async login({ email, password }: LoginRequest): Promise<UserResponse> {
    const user = await this.verifyCredentials(email, password);

    await this.signInService.signIn(user.id, { method: 'password' });

    return this.usersService.convertUserToUserResponse(user);
  }

  async logout(): Promise<void> {
    await this.signInService.signOut();
  }

  getCurrentUser(user: User): UserResponse {
    return this.usersService.convertUserToUserResponse(user);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    if (this.isRegistering()) {
      await this.deleteAbandonedPendingUsers();
      await this.usersService.createPendingUser(email);
    }

    return this.usersService.findUserWithPasswordHash(email);
  }

  async send({ email, url }: PasswordResetLink): Promise<void> {
    const user = await this.usersService.findUserWithPasswordHash(email);
    const hasPassword = Boolean(user?.passwordHash);

    await this.mailService.send(this.selectLinkMail(hasPassword), { to: email, data: { url } });
  }

  async updatePassword(userId: string, passwordHash: string): Promise<void> {
    await this.usersService.updatePasswordHash(userId, passwordHash);
  }

  /** Returns before the address is looked up, so neither the answer nor its timing reveals a User. */
  private requestLink(email: string, source: LINK_REQUEST_SOURCE): void {
    this.linkRequestSource.run(source, () => this.passwordResetService.request(email));
  }

  private async deleteAbandonedPendingUsers(): Promise<void> {
    const createdBefore = new Date(Date.now() - ABANDONED_PENDING_USER_AGE);
    const userIdsToKeep = await this.emailTokenStore.listUserIdsWithValidToken();

    await this.usersService.deletePendingUsers(createdBefore, userIdsToKeep);
  }

  private isRegistering(): boolean {
    return this.linkRequestSource.getStore() === LINK_REQUEST_SOURCE.REGISTER;
  }

  private selectLinkMail(hasPassword: boolean): Type<Mailable<LinkMailData>> {
    if (!hasPassword) {
      return FinishRegistrationMail;
    }

    return this.isRegistering() ? AlreadyRegisteredMail : ResetPasswordMail;
  }

  /** Takes the same time for an unknown address and a Pending user, which have no hash. */
  private async verifyCredentials(email: string, password: string): Promise<User> {
    const user = await this.usersService.findUserWithPasswordHash(email);
    const passwordHash = user?.passwordHash ?? undefined;
    const isCorrect = await this.passwordHasher.verify(password, passwordHash);

    if (!user || !isCorrect) {
      throw new UnauthorizedException(ERROR_MESSAGES.INVALID_CREDENTIALS, {
        errorCode: ERROR_CODE.INVALID_CREDENTIALS,
      });
    }

    return user;
  }
}
