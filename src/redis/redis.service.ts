import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import 'dotenv/config';

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error('REDIS_URL must be set');
    }

    super(redisUrl, { maxRetriesPerRequest: 2 });
  }

  onModuleDestroy = async (): Promise<void> => {
    await this.quit();
  };
}
