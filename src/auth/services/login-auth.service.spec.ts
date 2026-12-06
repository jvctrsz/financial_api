import { HttpException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PrismaService } from '../../prisma/prisma.service';
import { hashToken } from '../utils/hash-token.util';
import { makePrisma, makeUser, MockPrismaService } from './auth-test-utils';
import { GenerateAuthTokensService } from './generate-auth-tokens.service';
import { LoginAttemptsService } from './login-attempts.service';
import { LoginAuthService } from './login-auth.service';

jest.mock('argon2', () => {
  const actual = jest.requireActual<typeof import('argon2')>('argon2');

  return { ...actual, verify: jest.fn(actual.verify) };
});

describe('LoginAuthService', () => {
  const refreshTokenExpiresAt = new Date('2026-12-13T00:00:00.000Z');
  let prisma: MockPrismaService;
  let generateAuthTokensService: Pick<
    GenerateAuthTokensService,
    'generateTokens'
  >;
  let loginAttemptsService: Record<
    keyof Pick<
      LoginAttemptsService,
      'assertNotLocked' | 'registerFailure' | 'reset'
    >,
    jest.Mock
  >;
  let service: LoginAuthService;

  beforeEach(() => {
    prisma = makePrisma();
    generateAuthTokensService = {
      generateTokens: jest.fn(),
    };
    loginAttemptsService = {
      assertNotLocked: jest.fn(),
      registerFailure: jest.fn(),
      reset: jest.fn(),
    };
    service = new LoginAuthService(
      prisma as unknown as PrismaService,
      generateAuthTokensService as GenerateAuthTokensService,
      loginAttemptsService as unknown as LoginAttemptsService,
    );
  });

  it('deve retornar accessToken e refreshToken no login valido', async () => {
    const passwordHash = await argon2.hash('password-123');
    const user = makeUser({ passwordHash });

    prisma.user.findUnique.mockResolvedValue(user);
    (generateAuthTokensService.generateTokens as jest.Mock).mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      refreshTokenExpiresAt,
    });

    await expect(
      service.login({
        email: 'user@example.com',
        password: 'password-123',
      }),
    ).resolves.toEqual({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    });

    expect(generateAuthTokensService.generateTokens).toHaveBeenCalledWith(user);
    expect(prisma.refreshToken.create).toHaveBeenCalledWith({
      data: {
        userId: user.id,
        tokenHash: hashToken('refresh-token'),
        expiresAt: refreshTokenExpiresAt,
      },
    });
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: user.id, expiresAt: { lt: expect.any(Date) } },
    });
    expect(prisma.refreshToken.create.mock.calls[0][0].data.tokenHash).not.toBe(
      'refresh-token',
    );
  });

  it('deve criar registros independentes para multiplos logins do mesmo usuario', async () => {
    const passwordHash = await argon2.hash('password-123');
    const user = makeUser({ passwordHash });

    prisma.user.findUnique.mockResolvedValue(user);
    (generateAuthTokensService.generateTokens as jest.Mock)
      .mockResolvedValueOnce({
        accessToken: 'access-token-1',
        refreshToken: 'refresh-token-1',
        refreshTokenExpiresAt,
      })
      .mockResolvedValueOnce({
        accessToken: 'access-token-2',
        refreshToken: 'refresh-token-2',
        refreshTokenExpiresAt,
      });

    await service.login({
      email: 'user@example.com',
      password: 'password-123',
    });
    await service.login({
      email: 'user@example.com',
      password: 'password-123',
    });

    expect(prisma.refreshToken.create).toHaveBeenCalledTimes(2);
    expect(prisma.refreshToken.create).toHaveBeenNthCalledWith(1, {
      data: {
        userId: user.id,
        tokenHash: hashToken('refresh-token-1'),
        expiresAt: refreshTokenExpiresAt,
      },
    });
    expect(prisma.refreshToken.create).toHaveBeenNthCalledWith(2, {
      data: {
        userId: user.id,
        tokenHash: hashToken('refresh-token-2'),
        expiresAt: refreshTokenExpiresAt,
      },
    });
  });

  it('deve rejeitar credenciais invalidas com erro generico', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'password-123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('deve zerar falhas apos login valido', async () => {
    const passwordHash = await argon2.hash('password-123');

    prisma.user.findUnique.mockResolvedValue(makeUser({ passwordHash }));
    (generateAuthTokensService.generateTokens as jest.Mock).mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      refreshTokenExpiresAt,
    });

    await service.login({
      email: 'user@example.com',
      password: 'password-123',
    });

    expect(loginAttemptsService.reset).toHaveBeenCalledWith('user@example.com');
    expect(loginAttemptsService.registerFailure).not.toHaveBeenCalled();
  });

  it.each([
    ['usuario inexistente', null],
    ['senha errada', 'wrong-password'],
  ])('deve registrar falha com %s', async (_, storedPassword) => {
    prisma.user.findUnique.mockResolvedValue(
      storedPassword
        ? makeUser({ passwordHash: await argon2.hash(storedPassword) })
        : null,
    );

    await expect(
      service.login({ email: 'user@example.com', password: 'password-123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(loginAttemptsService.registerFailure).toHaveBeenCalledWith(
      'user@example.com',
    );
    expect(loginAttemptsService.reset).not.toHaveBeenCalled();
  });

  it('deve bloquear conta travada sem consultar o banco', async () => {
    loginAttemptsService.assertNotLocked.mockRejectedValue(
      new HttpException('locked', 429),
    );

    await expect(
      service.login({ email: 'user@example.com', password: 'password-123' }),
    ).rejects.toMatchObject({ status: 429 });

    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('deve verificar hash dummy quando o usuario nao existe', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'password-123' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(argon2.verify).toHaveBeenCalledWith(
      expect.any(String),
      'password-123',
    );
  });
});
