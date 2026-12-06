import { PrismaService } from '../../prisma/prisma.service';
import { FindAllFixedExpensesService } from './find-all-fixed-expenses.service';

describe('FindAllFixedExpensesService', () => {
  it('deve listar apenas gastos fixos ativos do usuario, com categoria e cartao', async () => {
    const fixedExpenses = [{ id: 'fixed-1' }];
    const prisma = {
      fixedExpense: { findMany: jest.fn().mockResolvedValue(fixedExpenses) },
    };
    const service = new FindAllFixedExpensesService(
      prisma as unknown as PrismaService,
    );

    await expect(service.findAllFixedExpenses('user-1')).resolves.toBe(
      fixedExpenses,
    );

    expect(prisma.fixedExpense.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', deletedAt: null },
      include: {
        category: { select: { id: true, name: true } },
        card: { select: { id: true, name: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  });
});
