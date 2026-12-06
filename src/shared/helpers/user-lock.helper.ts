import { Prisma } from '@prisma/client';

export const lockUserScope = (
  tx: Prisma.TransactionClient,
  scope: 'salaries' | 'cards',
  userId: string,
) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${scope}), hashtext(${userId}))`;
