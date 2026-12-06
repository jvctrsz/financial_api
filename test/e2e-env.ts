const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

export const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ??
  'postgresql://postgres:e2e@127.0.0.1:55433/financial_e2e';
export const E2E_REDIS_URL =
  process.env.E2E_REDIS_URL ?? 'redis://127.0.0.1:56380';

export const applyE2eEnv = () => {
  for (const url of [E2E_DATABASE_URL, E2E_REDIS_URL]) {
    if (!LOCAL_HOSTS.has(new URL(url).hostname)) {
      throw new Error(
        `E2E recusado: host ${new URL(url).hostname} não é local. A suíte apaga dados.`,
      );
    }
  }

  Object.assign(process.env, {
    DATABASE_URL: E2E_DATABASE_URL,
    DIRECT_URL: E2E_DATABASE_URL,
    REDIS_URL: E2E_REDIS_URL,
    JWT_ACCESS_SECRET: 'e2e-access-secret-with-at-least-32-chars',
    JWT_REFRESH_SECRET: 'e2e-refresh-secret-with-at-least-32-chars',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    FRONTEND_URL: 'http://localhost:5173',
    TRUST_PROXY: '0',
    NODE_ENV: 'test',
  });
};
