import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';

import {
  type ForgotPasswordRequest,
  forgotPasswordRequestSchema,
  type LoginRequest,
  loginRequestSchema,
  type RegisterRequest,
  registerRequestSchema,
  type SetPasswordRequest,
  setPasswordRequestSchema,
  type UserResponse,
} from '@base/contracts';
import { LinkLimitGuard, LoginLimitGuard } from '@commons/guards';
import type { User } from '@database/entities/users';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  @UseGuards(LinkLimitGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  register(@Body({ schema: registerRequestSchema }) request: RegisterRequest): void {
    return this.authService.register(request);
  }

  @Public()
  @Post('forgot-password')
  @UseGuards(LinkLimitGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  forgotPassword(
    @Body({ schema: forgotPasswordRequestSchema }) request: ForgotPasswordRequest,
  ): void {
    return this.authService.forgotPassword(request);
  }

  @Public()
  @Post('set-password')
  @HttpCode(HttpStatus.OK)
  setPassword(
    @Body({ schema: setPasswordRequestSchema }) request: SetPasswordRequest,
  ): Promise<UserResponse> {
    return this.authService.setPassword(request);
  }

  @Public()
  @Post('login')
  @UseGuards(LoginLimitGuard)
  @HttpCode(HttpStatus.OK)
  login(@Body({ schema: loginRequestSchema }) request: LoginRequest): Promise<UserResponse> {
    return this.authService.login(request);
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
