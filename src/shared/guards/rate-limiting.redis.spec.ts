import { Controller, Get, INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Throttle, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import Redis from 'ioredis';
import request from 'supertest';
import { RATE_LIMIT_TTL } from '../constants/rate-limit.constants';
import { UserThrottlerGuard } from './user-throttler.guard';

jest.setTimeout(15_000);

const redisUrl = process.env.REDIS_URL;
const describeWithRedis = redisUrl ? describe : describe.skip;
const REDIS_TEST_DB = 15;

@Controller('redis-rate-limit-test')
class RedisRateLimitTestController {
  @Get()
  @Throttle({ default: { limit: 3, ttl: RATE_LIMIT_TTL } })
  hit() {
    return { ok: true };
  }
}

const createInstance = async () => {
  const redis = new Redis(redisUrl as string, { db: REDIS_TEST_DB });
  const moduleRef = await Test.createTestingModule({
    imports: [
      JwtModule.register({}),
      ThrottlerModule.forRoot({
        throttlers: [{ limit: 100, ttl: RATE_LIMIT_TTL }],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    ],
    controllers: [RedisRateLimitTestController],
    providers: [
      { provide: ConfigService, useValue: { getOrThrow: () => 'secret' } },
      { provide: APP_GUARD, useClass: UserThrottlerGuard },
    ],
  }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();

  return { app, redis };
};

describeWithRedis('Rate limiting com Redis (multi-instancia)', () => {
  let instances: { app: INestApplication; redis: Redis }[];

  beforeEach(async () => {
    instances = [await createInstance(), await createInstance()];
    await instances[0].redis.flushdb();
  });

  afterEach(async () => {
    for (const { app, redis } of instances) {
      await app.close();
      await redis.quit();
    }
  });

  it('deve compartilhar o contador entre instancias diferentes', async () => {
    const [first, second] = instances.map(({ app }) =>
      request(app.getHttpServer() as Parameters<typeof request>[0]),
    );

    await first.get('/redis-rate-limit-test').expect(200);
    await second.get('/redis-rate-limit-test').expect(200);
    await first.get('/redis-rate-limit-test').expect(200);
    await second.get('/redis-rate-limit-test').expect(429);
  });
});
