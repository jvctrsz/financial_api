import { randomUUID } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from '../dto/login.dto';
import { hashToken } from '../utils/hash-token.util';
import { GenerateAuthTokensService } from './generate-auth-tokens.service';
import { LoginAttemptsService } from './login-attempts.service';

@Injectable()
export class LoginAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly generateAuthTokensService: GenerateAuthTokensService,
    private readonly loginAttemptsService: LoginAttemptsService,
  ) {}

  login = async (dto: LoginDto) => {
    await this.loginAttemptsService.assertNotLocked(dto.email);

    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    const isPasswordValid = await argon2.verify(
      user?.passwordHash ?? (await this.getDummyPasswordHash()),
      dto.password,
    );

    if (!user || !isPasswordValid) {
      throw await this.rejectInvalidCredentials(dto.email);
    }

    await this.loginAttemptsService.reset(dto.email);

    const tokens = await this.generateAuthTokensService.generateTokens(user);

    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id, expiresAt: { lt: new Date() } },
    });
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(tokens.refreshToken),
        expiresAt: tokens.refreshTokenExpiresAt,
      },
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  };

  private dummyPasswordHash?: Promise<string>;

  private getDummyPasswordHash = () =>
    (this.dummyPasswordHash ??= argon2.hash(randomUUID()));

  private rejectInvalidCredentials = async (email: string) => {
    await this.loginAttemptsService.registerFailure(email);

    return new UnauthorizedException('Credenciais invalidas.');
  };
}
