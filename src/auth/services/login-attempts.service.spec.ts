import { HttpException } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';
import { LOGIN_LOCKOUT } from '../../shared/constants/rate-limit.constants';
import { hashToken } from '../utils/hash-token.util';
import { LoginAttemptsService } from './login-attempts.service';

describe('LoginAttemptsService', () => {
  const expectedKey = `login-failures:${hashToken('user@example.com')}`;
  let redis: {
    get: jest.Mock;
    del: jest.Mock;
    multi: jest.Mock;
  };
  let pipeline: { incr: jest.Mock; expire: jest.Mock; exec: jest.Mock };
  let service: LoginAttemptsService;

  beforeEach(() => {
    pipeline = {
      incr: jest.fn().mockReturnThis(),
      expire: jest.fn().mockReturnThis(),
      exec: jest.fn(),
    };
    redis = {
      get: jest.fn(),
      del: jest.fn(),
      multi: jest.fn(() => pipeline),
    };
    service = new LoginAttemptsService(redis as unknown as RedisService);
  });

  it('deve permitir login abaixo do limite de falhas', async () => {
    redis.get.mockResolvedValue(String(LOGIN_LOCKOUT.maxFailures - 1));

    await expect(service.assertNotLocked('user@example.com')).resolves.toBe(
      undefined,
    );
  });

  it('deve bloquear com 429 ao atingir o limite de falhas', async () => {
    redis.get.mockResolvedValue(String(LOGIN_LOCKOUT.maxFailures));

    const error = await service
      .assertNotLocked('user@example.com')
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
  });

  it('deve usar a mesma chave para variacoes de caixa e espacos', async () => {
    await service.assertNotLocked('  User@Example.COM ');

    expect(redis.get).toHaveBeenCalledWith(expectedKey);
  });

  it('deve incrementar falhas renovando a expiracao', async () => {
    await service.registerFailure('user@example.com');

    expect(pipeline.incr).toHaveBeenCalledWith(expectedKey);
    expect(pipeline.expire).toHaveBeenCalledWith(
      expectedKey,
      LOGIN_LOCKOUT.windowSeconds,
    );
    expect(pipeline.exec).toHaveBeenCalled();
  });

  it('deve zerar falhas no reset', async () => {
    await service.reset('user@example.com');

    expect(redis.del).toHaveBeenCalledWith(expectedKey);
  });

  it('nao deve gravar o email em texto puro na chave', async () => {
    await service.registerFailure('user@example.com');

    expect(pipeline.incr).not.toHaveBeenCalledWith(
      expect.stringContaining('user@example.com'),
    );
  });
});
