import { TransactionsController } from './transactions.controller';

describe('TransactionsController', () => {
  const userId = 'user-1';
  const services = {
    create: { createTransaction: jest.fn() },
    findAll: { findAllTransactions: jest.fn() },
    delete: { deleteTransaction: jest.fn() },
    pay: { payTransaction: jest.fn() },
  };
  const controller = new TransactionsController(
    services.create as never,
    services.findAll as never,
    services.delete as never,
    services.pay as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('deve delegar cada rota ao service com o userId autenticado', () => {
    const dto = {
      amount: 10,
      description: 'Lanche',
      transactionDate: '2026-01-10',
      categoryId: 'category-1',
      type: 'PIX' as const,
    };
    const query = { billingMonth: '2026-01' };

    void controller.create(userId, dto);
    void controller.findAll(userId, query);
    void controller.delete(userId, 'transaction-1');
    void controller.pay(userId, 'transaction-1');

    expect(services.create.createTransaction).toHaveBeenCalledWith(userId, dto);
    expect(services.findAll.findAllTransactions).toHaveBeenCalledWith(
      userId,
      query,
    );
    expect(services.delete.deleteTransaction).toHaveBeenCalledWith(
      userId,
      'transaction-1',
    );
    expect(services.pay.payTransaction).toHaveBeenCalledWith(
      userId,
      'transaction-1',
    );
  });

  it('deve retornar o resultado do service', () => {
    const transactions = [{ id: 'transaction-1' }];
    services.findAll.findAllTransactions.mockReturnValue(transactions);

    expect(controller.findAll(userId, {})).toBe(transactions);
  });
});
