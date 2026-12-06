import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import {
  configureApp,
  getFrontendOrigins,
  getTrustProxyHops,
} from './app-bootstrap';

jest.setTimeout(15_000);

describe('getFrontendOrigins', () => {
  it('deve normalizar apenas barras finais da origem', () => {
    expect(getFrontendOrigins('https://app.example.com///')).toEqual([
      'https://app.example.com',
    ]);
  });

  it('deve aceitar uma lista explicita de origens', () => {
    expect(
      getFrontendOrigins('http://localhost:5173/, https://app.example.com///'),
    ).toEqual(['http://localhost:5173', 'https://app.example.com']);
  });

  it('deve rejeitar configuracao ausente para nao habilitar wildcard', () => {
    expect(() => getFrontendOrigins('')).toThrow(
      'FRONTEND_URL must contain at least one explicit origin',
    );
  });

  it('deve rejeitar wildcard explicitamente configurado', () => {
    expect(() => getFrontendOrigins('*')).toThrow(
      'FRONTEND_URL must contain at least one explicit origin',
    );
  });
});

describe('configureApp CORS', () => {
  let app: INestApplication;

  afterEach(async () => {
    await app?.close();
  });

  it('deve responder o preflight com origem exata e credentials', async () => {
    const frontendOrigin = 'https://app.example.com';
    const testingModule = await Test.createTestingModule({}).compile();
    app = testingModule.createNestApplication();

    const previousFrontendUrl = process.env.FRONTEND_URL;
    process.env.FRONTEND_URL = `${frontendOrigin}/`;

    try {
      configureApp(app);
      await app.init();

      await request(app.getHttpServer())
        .options('/auth/refresh')
        .set('Origin', frontendOrigin)
        .set('Access-Control-Request-Method', 'POST')
        .expect(204)
        .expect('access-control-allow-origin', frontendOrigin)
        .expect('access-control-allow-credentials', 'true')
        .expect('x-content-type-options', 'nosniff');
    } finally {
      if (previousFrontendUrl === undefined) {
        delete process.env.FRONTEND_URL;
      } else {
        process.env.FRONTEND_URL = previousFrontendUrl;
      }
    }
  });
});

describe('getTrustProxyHops', () => {
  it('deve desligar trust proxy quando ausente', () => {
    expect(getTrustProxyHops(undefined)).toBe(0);
  });

  it('deve aceitar quantidade de proxies', () => {
    expect(getTrustProxyHops('1')).toBe(1);
  });

  it.each(['-1', '1.5', 'true'])('deve rejeitar valor invalido %s', (value) => {
    expect(() => getTrustProxyHops(value)).toThrow(
      'TRUST_PROXY must be a non-negative integer',
    );
  });
});

describe('configureApp trust proxy', () => {
  let app: INestApplication;
  const previousEnv = { ...process.env };

  afterEach(async () => {
    await app?.close();
    process.env = { ...previousEnv };
  });

  const requestIp = async (trustProxy: string) => {
    process.env.FRONTEND_URL = 'https://app.example.com';
    process.env.TRUST_PROXY = trustProxy;
    const testingModule = await Test.createTestingModule({}).compile();
    app = testingModule.createNestApplication();
    configureApp(app);
    app.use(
      '/ip',
      (req: { ip: string }, res: { json: (body: unknown) => void }) =>
        res.json({ ip: req.ip }),
    );
    await app.init();

    const response = await request(app.getHttpServer())
      .get('/ip')
      .set('X-Forwarded-For', '203.0.113.7');

    return (response.body as { ip: string }).ip;
  };

  it('deve ignorar X-Forwarded-For sem proxy confiavel', async () => {
    expect(await requestIp('0')).not.toBe('203.0.113.7');
  });

  it('deve usar X-Forwarded-For com um proxy confiavel', async () => {
    expect(await requestIp('1')).toBe('203.0.113.7');
  });
});
