import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { User } from '@prisma/client';
import type { JwtPayload } from '../strategies/jwt.strategy';

type TokenUser = Pick<User, 'id' | 'email' | 'tokenVersion'>;

export type RefreshTokenPayload = {
  sub: string;
  email: string;
  type: 'refresh';
};

type GeneratedRefreshToken = {
  refreshToken: string;
  refreshTokenExpiresAt: Date;
};

type Tokens = GeneratedRefreshToken & {
  accessToken: string;
};

@Injectable()
export class GenerateAuthTokensService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  generateTokens = async (user: TokenUser): Promise<Tokens> => ({
    accessToken: await this.generateAccessToken(user),
    ...(await this.generateRefreshToken(user)),
  });

  generateAccessToken = async (user: TokenUser) =>
    this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        type: 'access',
        ver: user.tokenVersion,
      } satisfies JwtPayload,
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.getJwtExpiresIn('JWT_ACCESS_EXPIRES_IN', '15m'),
      },
    );

  generateRefreshToken = async (
    user: TokenUser,
  ): Promise<GeneratedRefreshToken> => {
    const refreshToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        type: 'refresh',
      } satisfies RefreshTokenPayload,
      {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.getJwtExpiresIn('JWT_REFRESH_EXPIRES_IN', '7d'),
        jwtid: randomUUID(),
      },
    );
    const { exp } = this.jwtService.decode<{ exp: number }>(refreshToken);

    return { refreshToken, refreshTokenExpiresAt: new Date(exp * 1000) };
  };

  private getJwtExpiresIn = (
    key: string,
    fallback: string,
  ): NonNullable<JwtSignOptions['expiresIn']> =>
    this.configService.get<string>(key, fallback) as NonNullable<
      JwtSignOptions['expiresIn']
    >;
}
