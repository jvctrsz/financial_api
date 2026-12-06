import { validateEnv } from './validate-env';

const access = 'a'.repeat(32);
const refresh = 'b'.repeat(32);

describe('validateEnv', () => {
  it('deve aceitar segredos distintos com 32+ caracteres', () => {
    const config = { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: refresh };

    expect(validateEnv(config)).toBe(config);
  });

  it.each([
    ['ausente', { JWT_REFRESH_SECRET: refresh }, 'JWT_ACCESS_SECRET'],
    [
      'curto',
      { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: 'change-me' },
      'JWT_REFRESH_SECRET',
    ],
    [
      'igual',
      { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: access },
      'must differ',
    ],
  ])('deve recusar segredo %s', (_, config, message) => {
    expect(() => validateEnv(config)).toThrow(message);
  });
});
