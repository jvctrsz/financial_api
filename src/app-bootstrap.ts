import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaExceptionFilter } from './shared/filters/prisma-exception.filter';

export const getFrontendOrigins = (frontendUrl = process.env.FRONTEND_URL) => {
  const origins = frontendUrl
    ?.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (!origins?.length || origins.includes('*')) {
    throw new Error('FRONTEND_URL must contain at least one explicit origin');
  }

  return origins;
};

export const getTrustProxyHops = (trustProxy = process.env.TRUST_PROXY) => {
  const hops = Number(trustProxy ?? 0);

  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error('TRUST_PROXY must be a non-negative integer');
  }

  return hops;
};

export const configureApp = (app: INestApplication) => {
  (app as NestExpressApplication).set('trust proxy', getTrustProxyHops());
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: getFrontendOrigins(),
    credentials: true,
  });
  app.useGlobalFilters(
    new PrismaExceptionFilter(app.get(HttpAdapterHost).httpAdapter),
  );
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
};
