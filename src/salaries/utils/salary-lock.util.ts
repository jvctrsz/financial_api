import { Prisma } from '@prisma/client';

export const lockUserSalaries = (
  tx: Prisma.TransactionClient,
  userId: string,
) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
