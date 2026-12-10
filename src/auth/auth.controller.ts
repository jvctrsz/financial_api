import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_RATE_LIMIT } from '../shared/constants/rate-limit.constants';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { LoginAuthService } from './services/login-auth.service';
import { LogoutAuthService } from './services/logout-auth.service';
import { RefreshAuthService } from './services/refresh-auth.service';
import { RegisterAuthService } from './services/register-auth.service';
import { getRefreshTokenCookieOptions } from './utils/refresh-token-cookie.util';

type RefreshRequest = Request & {
  cookies: {
    refreshToken?: string;
  };
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerAuthService: RegisterAuthService,
    private readonly loginAuthService: LoginAuthService,
    private readonly refreshAuthService: RefreshAuthService,
    private readonly logoutAuthService: LogoutAuthService,
  ) {}

  @Post('register')
  @Throttle(AUTH_RATE_LIMIT)
  register(@Body() dto: RegisterDto) {
    return this.registerAuthService.register(dto);
  }

  @Post('login')
  @Throttle(AUTH_RATE_LIMIT)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, refreshToken } =
      await this.loginAuthService.login(dto);

    this.setRefreshTokenCookie(response, refreshToken);

    return { accessToken };
  }

  @Post('refresh')
  @Throttle(AUTH_RATE_LIMIT)
  async refresh(
    @Req() request: RefreshRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { accessToken, refreshToken } = await this.refreshAuthService.refresh(
      request.cookies.refreshToken ?? '',
    );

    this.setRefreshTokenCookie(response, refreshToken);

    return { accessToken };
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: RefreshRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.logoutAuthService.logout(request.cookies.refreshToken);
    response.clearCookie('refreshToken', getRefreshTokenCookieOptions());
  }

  private setRefreshTokenCookie = (
    response: Response,
    refreshToken: string,
  ) => {
    response.cookie(
      'refreshToken',
      refreshToken,
      getRefreshTokenCookieOptions(),
    );
  };
}
