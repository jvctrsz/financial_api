import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import * as hashTokenUtil from '../utils/hash-token.util';
import { makePrisma, makeUser, MockPrismaService } from './auth-test-utils';
import { GenerateAuthTokensService } from './generate-auth-tokens.service';
import {
  REFRESH_REUSE_GRACE_MS,
  RefreshAuthService,
} from './refresh-auth.service';

describe('RefreshAuthService', () => {
  const user = makeUser({ tokenVersion: 2 });
  const newExpiresAt = new Date('2026-12-13T00:00:00.000Z');
  let jwtService: Pick<JwtService, 'verifyAsync'>;
  let configService: Pick<ConfigService, 'getOrThrow'>;
  let generateAuthTokensService: Pick<
    GenerateAuthTokensService,
    'generateAccessToken' | 'generateRefreshToken'
  >;
  let prisma: MockPrismaService;
  let service: RefreshAuthService;

  beforeEach(() => {
    jwtService = {
      verifyAsync: jest.fn().mockResolvedValue({
        sub: user.id,
        email: user.email,
        type: 'refresh',
      }),
    };
    configService = {
      getOrThrow: jest.fn(() => 'refresh-secret'),
    };
    generateAuthTokensService = {
      generateAccessToken: jest.fn().mockResolvedValue('new-access-token'),
      generateRefreshToken: jest.fn().mockResolvedValue({
        refreshToken: 'new-refresh-token',
        refreshTokenExpiresAt: newExpiresAt,
      }),
    };
    prisma = makePrisma();
    prisma.user.findUniqueOrThrow.mockResolvedValue(user);
    service = new RefreshAuthService(
      jwtService as JwtService,
      configService as ConfigService,
      generateAuthTokensService as GenerateAuthTokensService,
      prisma as unknown as PrismaService,
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('deve rotacionar refreshToken valido e renovar accessToken', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await expect(service.refresh('refresh-token')).resolves.toEqual({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });

    expect(jwtService.verifyAsync).toHaveBeenCalledWith('refresh-token', {
      secret: 'refresh-secret',
    });
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: hashTokenUtil.hashToken('refresh-token'),
        revokedAt: null,
        expiresAt: {
          gt: expect.any(Date),
        },
      },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: {
        userId: user.id,
        tokenHash: hashTokenUtil.hashToken('new-refresh-token'),
        expiresAt: newExpiresAt,
      },
    });
    expect(generateAuthTokensService.generateAccessToken).toHaveBeenCalledWith(
      user,
    );
    expect(
      prisma.refreshToken.updateMany.mock.invocationCallOrder[0],
    ).toBeLessThan(prisma.refreshToken.create.mock.invocationCallOrder[0]);
  });

  it('deve rejeitar refreshToken invalido', async () => {
    (jwtService.verifyAsync as jest.Mock).mockRejectedValue(
      new Error('invalid token'),
    );

    await expect(service.refresh('invalid-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('deve rejeitar token que nao e do tipo refresh', async () => {
    (jwtService.verifyAsync as jest.Mock).mockResolvedValue({
      sub: user.id,
      email: user.email,
    });

    await expect(service.refresh('legacy-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(prisma.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('deve rejeitar refreshToken sem registro sem revogar sessoes', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });
    prisma.refreshToken.findUnique.mockResolvedValue(null);

    await expect(service.refresh('missing-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });

  it('deve revogar todas as sessoes ao detectar reuso de token revogado', async () => {
    prisma.refreshToken.updateMany.mockResolvedValueOnce({ count: 0 });
    prisma.refreshToken.findUnique.mockResolvedValue({
      userId: user.id,
      revokedAt: new Date(Date.now() - REFRESH_REUSE_GRACE_MS - 1000),
    });

    await expect(service.refresh('reused-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: hashTokenUtil.hashToken('reused-token') },
      select: { userId: true, revokedAt: true },
    });
    expect(prisma.refreshToken.updateMany).toHaveBeenLastCalledWith({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prisma.refreshToken.create).not.toHaveBeenCalled();
  });

  it('deve tolerar reuso dentro da janela de refresh concorrente', async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 0 });
    prisma.refreshToken.findUnique.mockResolvedValue({
      userId: user.id,
      revokedAt: new Date(),
    });

    await expect(service.refresh('recent-token')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(1);
  });

  it('deve permitir apenas uma rotação concorrente do mesmo refreshToken', async () => {
    prisma.refreshToken.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    prisma.refreshToken.findUnique.mockResolvedValue({
      userId: user.id,
      revokedAt: new Date(),
    });

    const results = await Promise.allSettled([
      service.refresh('refresh-token'),
      service.refresh('refresh-token'),
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0]).toMatchObject({
      reason: expect.any(UnauthorizedException),
    });
    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(1);
    expect(prisma.refreshToken.updateMany).toHaveBeenCalledTimes(2);
  });

  it('deve calcular o tokenHash de entrada uma unica vez por chamada', async () => {
    const hashTokenSpy = jest.spyOn(hashTokenUtil, 'hashToken');

    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await service.refresh('refresh-token');

    expect(
      hashTokenSpy.mock.calls.filter(([token]) => token === 'refresh-token'),
    ).toHaveLength(1);
  });
});
