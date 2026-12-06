export type MockPrismaService = {
  card: {
    create: jest.Mock;
    count: jest.Mock;
    findMany: jest.Mock;
    findFirst: jest.Mock;
    update: jest.Mock;
    updateMany: jest.Mock;
    delete: jest.Mock;
  };
  transaction: {
    findFirst: jest.Mock;
  };
  fixedExpense: { findFirst: jest.Mock };
  installmentExpense: { findFirst: jest.Mock };
  $executeRaw: jest.Mock;
  $transaction: <T>(
    callback: (tx: MockPrismaService) => Promise<T>,
  ) => Promise<T>;
};

export const makePrisma = (): MockPrismaService => {
  const prisma: MockPrismaService = {
    card: {
      create: jest.fn(),
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
    transaction: {
      findFirst: jest.fn(),
    },
    fixedExpense: { findFirst: jest.fn().mockResolvedValue(null) },
    installmentExpense: { findFirst: jest.fn().mockResolvedValue(null) },
    $executeRaw: jest.fn(),
    $transaction: <T>(callback: (tx: MockPrismaService) => Promise<T>) =>
      callback(prisma),
  };

  return prisma;
};
