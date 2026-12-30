import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';

import {
  type ForgotPasswordInput,
  forgotPasswordSchema,
  type LoginInput,
  loginSchema,
  type RegisterInput,
  registerSchema,
  type SetPasswordInput,
  setPasswordSchema,
  type UserResponse,
} from '@base/contracts';
import type { User } from '@database/entities/users';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.ACCEPTED)
  register(@Body({ schema: registerSchema }) input: RegisterInput): void {
    return this.authService.register(input);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.ACCEPTED)
  forgotPassword(@Body({ schema: forgotPasswordSchema }) input: ForgotPasswordInput): void {
    return this.authService.forgotPassword(input);
  }

  @Public()
  @Post('set-password')
  @HttpCode(HttpStatus.OK)
  setPassword(@Body({ schema: setPasswordSchema }) input: SetPasswordInput): Promise<UserResponse> {
    return this.authService.setPassword(input);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body({ schema: loginSchema }) input: LoginInput): Promise<UserResponse> {
    return this.authService.login(input);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(): Promise<void> {
    return this.authService.logout();
  }

  @Get('me')
  getCurrentUser(@CurrentUser() user: User): UserResponse {
    return this.authService.getCurrentUser(user);
  }
}
