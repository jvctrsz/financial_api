import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { makeUser } from './auth-test-utils';
import { GenerateAuthTokensService } from './generate-auth-tokens.service';

describe('GenerateAuthTokensService', () => {
  let jwtService: JwtService;
  let configService: ConfigService;
  let service: GenerateAuthTokensService;

  beforeEach(() => {
    jwtService = new JwtService({});
    configService = new ConfigService({
      JWT_ACCESS_SECRET: 'access-secret',
      JWT_REFRESH_SECRET: 'refresh-secret',
      JWT_ACCESS_EXPIRES_IN: '15m',
      JWT_REFRESH_EXPIRES_IN: '3d',
    });
    service = new GenerateAuthTokensService(jwtService, configService);
  });

  it('deve gerar accessToken com type e versao de sessao', async () => {
    const { accessToken } = await service.generateTokens(
      makeUser({ tokenVersion: 4 }),
    );

    await expect(
      jwtService.verifyAsync(accessToken, { secret: 'access-secret' }),
    ).resolves.toMatchObject({
      sub: 'user-1',
      email: 'user@example.com',
      type: 'access',
      ver: 4,
    });
  });

  it('deve gerar refreshToken unico com type e expiracao de JWT_REFRESH_EXPIRES_IN', async () => {
    const user = makeUser();
    const first = await service.generateRefreshToken(user);
    const second = await service.generateRefreshToken(user);
    const payload = await jwtService.verifyAsync<{ exp: number; iat: number }>(
      first.refreshToken,
      {
        secret: 'refresh-secret',
      },
    );

    expect(first.refreshToken).not.toBe(second.refreshToken);
    expect(payload).toMatchObject({
      sub: 'user-1',
      type: 'refresh',
      jti: expect.any(String),
    });
    expect(first.refreshTokenExpiresAt.getTime()).toBe(payload.exp * 1000);
    expect(payload.exp - payload.iat).toBe(3 * 24 * 60 * 60);
  });
});
