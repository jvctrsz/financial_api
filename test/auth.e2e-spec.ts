import { INestApplication } from '@nestjs/common';
import {
  bearer,
  createE2eApp,
  http,
  PASSWORD,
  resetState,
  signUp,
} from './helpers';

describe('Auth (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createE2eApp();
    await resetState(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('registro não expõe hash de senha nem versão de sessão', async () => {
    const response = await http(app)
      .post('/auth/register')
      .send({ name: 'Ana', email: '  Ana@Example.com ', password: PASSWORD })
      .expect(201);

    expect(response.body).toMatchObject({ email: 'ana@example.com' });
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('tokenVersion');
  });

  it('login, rota protegida, refresh e logout', async () => {
    const { token, cookie } = await signUp(app, 'bruno@example.com');

    expect(cookie.join(';')).toMatch(/refreshToken=.*HttpOnly/i);
    expect(cookie.join(';')).toMatch(/Path=\/auth/);

    await http(app).get('/users/me').expect(401);
    await http(app)
      .get('/users/me')
      .set(bearer(token))
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({ email: 'bruno@example.com' }),
      );

    const refreshed = await http(app)
      .post('/auth/refresh')
      .set('Cookie', cookie)
      .expect(201);
    const newCookie = refreshed.get('Set-Cookie') ?? [];
    await http(app)
      .get('/users/me')
      .set(bearer((refreshed.body as { accessToken: string }).accessToken))
      .expect(200);

    await http(app).post('/auth/logout').set('Cookie', newCookie).expect(204);
    await http(app).post('/auth/refresh').set('Cookie', newCookie).expect(401);
  });

  it('senha errada retorna 401', async () => {
    await http(app)
      .post('/auth/login')
      .send({ email: 'bruno@example.com', password: 'senha-errada-123' })
      .expect(401);
  });
});
