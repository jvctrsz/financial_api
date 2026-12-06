import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApp } from '../src/app-bootstrap';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { RedisService } from '../src/redis/redis.service';

export const PASSWORD = 'senha-segura-123';

export const createE2eApp = async () => {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
};

export const resetState = async (app: INestApplication) => {
  const prisma = app.get(PrismaService);
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  await prisma.$executeRawUnsafe(
    `TRUNCATE ${tables.map(({ tablename }) => `"${tablename}"`).join(', ')} CASCADE`,
  );
  await app.get(RedisService).flushdb();
};

export const http = (app: INestApplication) =>
  request(app.getHttpServer() as App);

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const signUp = async (app: INestApplication, email: string) => {
  await http(app)
    .post('/auth/register')
    .send({ name: 'E2E', email, password: PASSWORD })
    .expect(201);
  const login = await http(app)
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(201);

  return {
    token: (login.body as { accessToken: string }).accessToken,
    cookie: login.get('Set-Cookie') ?? [],
  };
};

export const createSubcategory = async (
  app: INestApplication,
  token: string,
) => {
  const root = await http(app)
    .post('/categories')
    .set(bearer(token))
    .send({ name: 'Moradia' })
    .expect(201);
  const sub = await http(app)
    .post('/categories')
    .set(bearer(token))
    .send({ name: 'Aluguel', parentId: (root.body as { id: string }).id })
    .expect(201);

  return (sub.body as { id: string }).id;
};
