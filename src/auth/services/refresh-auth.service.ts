import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { hashToken } from '../utils/hash-token.util';
import {
  GenerateAuthTokensService,
  type RefreshTokenPayload,
} from './generate-auth-tokens.service';

export const REFRESH_REUSE_GRACE_MS = 30_000;

type RefreshAuthResult = {
  accessToken: string;
  refreshToken: string;
};

@Injectable()
export class RefreshAuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly generateAuthTokensService: GenerateAuthTokensService,
    private readonly prisma: PrismaService,
  ) {}

  refresh = async (refreshToken: string): Promise<RefreshAuthResult> => {
    if (!refreshToken) {
      throw this.invalidRefreshTokenError();
    }

    const now = new Date();
    const payload = await this.verifyRefreshToken(refreshToken);
    const tokenHash = hashToken(refreshToken);

    const result = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.refreshToken.updateMany({
        where: {
          tokenHash,
          revokedAt: null,
          expiresAt: {
            gt: now,
          },
        },
        data: { revokedAt: now },
      });

      if (count === 0) {
        return null;
      }

      const user = await tx.user.findUniqueOrThrow({
        where: { id: payload.sub },
      });
      const { refreshToken: newRefreshToken, refreshTokenExpiresAt } =
        await this.generateAuthTokensService.generateRefreshToken(user);

      await tx.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(newRefreshToken),
          expiresAt: refreshTokenExpiresAt,
        },
      });

      const accessToken =
        await this.generateAuthTokensService.generateAccessToken(user);

      return { accessToken, refreshToken: newRefreshToken };
    });

    if (!result) {
      await this.revokeAllSessionsOnReuse(tokenHash, now);
      throw this.invalidRefreshTokenError();
    }

    return result;
  };

  private revokeAllSessionsOnReuse = async (tokenHash: string, now: Date) => {
    const persistedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: { userId: true, revokedAt: true },
    });

    if (
      !persistedToken?.revokedAt ||
      now.getTime() - persistedToken.revokedAt.getTime() <
        REFRESH_REUSE_GRACE_MS
    ) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: { userId: persistedToken.userId, revokedAt: null },
      data: { revokedAt: now },
    });
  };

  private verifyRefreshToken = async (refreshToken: string) => {
    let payload: RefreshTokenPayload;

    try {
      payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
        refreshToken,
        {
          secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        },
      );
    } catch {
      throw this.invalidRefreshTokenError();
    }

    if (payload.type !== 'refresh') {
      throw this.invalidRefreshTokenError();
    }

    return payload;
  };

  private invalidRefreshTokenError = () =>
    new UnauthorizedException('Refresh token invalido.');
}
