export type MockPrismaService = {
  $transaction: jest.Mock;
  user: {
    findUnique: jest.Mock;
    update: jest.Mock;
  };
  refreshToken: {
    updateMany: jest.Mock;
  };
};

export const makePrisma = (): MockPrismaService => {
  const prisma: MockPrismaService = {
    $transaction: jest.fn(),
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      updateMany: jest.fn(),
    },
  };

  prisma.$transaction.mockImplementation((callback) => callback(prisma));

  return prisma;
};
