import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { makePrisma, MockPrismaService } from '../services/auth-test-utils';
import { JwtPayload, JwtStrategy } from './jwt.strategy';

describe('JwtStrategy', () => {
  const payload: JwtPayload = {
    sub: 'user-1',
    email: 'user@example.com',
    type: 'access',
    ver: 1,
  };
  let prisma: MockPrismaService;
  let strategy: JwtStrategy;

  beforeEach(() => {
    prisma = makePrisma();
    strategy = new JwtStrategy(
      new ConfigService({ JWT_ACCESS_SECRET: 'access-secret' }),
      prisma as unknown as PrismaService,
    );
  });

  it('deve aceitar accessToken com versao de sessao atual', async () => {
    prisma.user.findUnique.mockResolvedValue({ tokenVersion: 1 });

    await expect(strategy.validate(payload)).resolves.toEqual({
      id: 'user-1',
      email: 'user@example.com',
    });
  });

  it.each([
    ['tipo diferente de access', { ...payload, type: 'refresh' }, 1],
    ['versao de sessao antiga', payload, 2],
    ['usuario inexistente', payload, null],
  ])('deve rejeitar %s', async (_, tokenPayload, tokenVersion) => {
    prisma.user.findUnique.mockResolvedValue(
      tokenVersion === null ? null : { tokenVersion },
    );

    await expect(
      strategy.validate(tokenPayload as JwtPayload),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
