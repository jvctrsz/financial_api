import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';
import { LOGIN_LOCKOUT } from '../../shared/constants/rate-limit.constants';
import { hashToken } from '../utils/hash-token.util';

@Injectable()
export class LoginAttemptsService {
  constructor(private readonly redis: RedisService) {}

  assertNotLocked = async (email: string): Promise<void> => {
    const failures = Number((await this.redis.get(this.key(email))) ?? 0);

    if (failures >= LOGIN_LOCKOUT.maxFailures) {
      throw new HttpException(
        'Muitas tentativas de login. Tente novamente mais tarde.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  };

  registerFailure = async (email: string): Promise<void> => {
    const key = this.key(email);

    await this.redis
      .multi()
      .incr(key)
      .expire(key, LOGIN_LOCKOUT.windowSeconds)
      .exec();
  };

  reset = async (email: string): Promise<void> => {
    await this.redis.del(this.key(email));
  };

  private key = (email: string) =>
    `login-failures:${hashToken(email.trim().toLowerCase())}`;
}
