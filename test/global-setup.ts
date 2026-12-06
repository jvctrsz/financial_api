import { execSync } from 'node:child_process';
import { applyE2eEnv } from './e2e-env';

export default () => {
  applyE2eEnv();
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: process.env });
};
