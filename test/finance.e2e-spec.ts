import { INestApplication } from '@nestjs/common';
import { todayAsUtcDateOnly } from '../src/salaries/utils/date-only.util';
import {
  bearer,
  createE2eApp,
  createSubcategory,
  http,
  resetState,
  signUp,
} from './helpers';

type Transaction = {
  id: string;
  amount: string;
  fixedExpenseId: string | null;
  installmentExpenseId: string | null;
  periodId: string | null;
};

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

describe('Salário, gastos fixos e parcelamento (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let categoryId: string;

  const today = todayAsUtcDateOnly();
  const previousMonthPaidAt = isoDate(
    new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 5)),
  );
  const todayIso = isoDate(today);

  const transactionsOf = async (periodId: string) =>
    (
      await http(app)
        .get('/transactions')
        .query({ periodId })
        .set(bearer(token))
        .expect(200)
    ).body as Transaction[];

  beforeAll(async () => {
    app = await createE2eApp();
    await resetState(app);
    token = (await signUp(app, 'financas@example.com')).token;
    categoryId = await createSubcategory(app, token);
  });

  afterAll(async () => {
    await app.close();
  });

  it('conta sem salário recebe NO_SALARY_PERIOD no saldo', async () => {
    const response = await http(app)
      .get('/reports/balance')
      .set(bearer(token))
      .expect(404);
    expect(response.body).toMatchObject({ code: 'NO_SALARY_PERIOD' });
  });

  it('fluxo completo de períodos, relatórios e exclusão do salário', async () => {
    const first = await http(app)
      .post('/salaries')
      .set(bearer(token))
      .send({ amount: 3000, paidAt: previousMonthPaidAt })
      .expect(201);
    const firstPeriodId = (first.body as { period: { id: string } }).period.id;

    await http(app)
      .post('/fixed-expenses')
      .set(bearer(token))
      .send({
        name: 'Aluguel',
        amount: 100,
        categoryId,
        paymentMethod: 'PIX',
        chargeDay: 28,
        startInCurrentPeriod: true,
      })
      .expect(201);

    for (const amount of [0.1, 0.2]) {
      await http(app)
        .post('/transactions')
        .set(bearer(token))
        .send({
          amount,
          description: 'Café',
          transactionDate: todayIso,
          categoryId,
          type: 'PIX',
        })
        .expect(201);
    }

    const second = await http(app)
      .post('/salaries')
      .set(bearer(token))
      .send({ amount: 5000, paidAt: todayIso })
      .expect(201);
    const secondPeriodId = (second.body as { period: { id: string } }).period
      .id;

    const secondPeriodTransactions = await transactionsOf(secondPeriodId);
    expect(
      secondPeriodTransactions.filter((t) => t.fixedExpenseId),
    ).toHaveLength(1);
    expect(
      secondPeriodTransactions.filter((t) => !t.fixedExpenseId),
    ).toHaveLength(2);
    expect(
      (await transactionsOf(firstPeriodId)).filter((t) => !t.fixedExpenseId),
    ).toHaveLength(0);

    const report = await http(app)
      .get(`/reports/period/${secondPeriodId}`)
      .set(bearer(token))
      .expect(200);
    expect(report.body).toMatchObject({
      totals: { salary: 5000, transactions: 100.3, available: 4899.7 },
    });

    await http(app)
      .delete(
        `/salaries/${(second.body as { salary: { id: string } }).salary.id}`,
      )
      .set(bearer(token))
      .expect(400);

    for (const transaction of secondPeriodTransactions.filter(
      (t) => !t.fixedExpenseId,
    )) {
      await http(app)
        .delete(`/transactions/${transaction.id}`)
        .set(bearer(token))
        .expect(200);
    }

    await http(app)
      .delete(
        `/salaries/${(second.body as { salary: { id: string } }).salary.id}`,
      )
      .set(bearer(token))
      .expect(200);

    const balance = await http(app)
      .get('/reports/balance')
      .set(bearer(token))
      .expect(200);
    expect(balance.body).toMatchObject({
      periodId: firstPeriodId,
      periodEnd: null,
    });
  });

  it('parcelamento gera as parcelas e a listagem não traz as transações', async () => {
    await http(app)
      .post('/installment-expenses')
      .set(bearer(token))
      .send({
        description: 'Curso',
        totalAmount: 100,
        installmentAmount: 33.33,
        totalInstallments: 3,
        paymentMethod: 'BOLETO',
        purchaseDate: todayIso,
        categoryId,
      })
      .expect(201);

    const balance = await http(app)
      .get('/reports/balance')
      .set(bearer(token))
      .expect(200);
    const currentPeriodId = (balance.body as { periodId: string }).periodId;
    const firstInstallment = (await transactionsOf(currentPeriodId)).filter(
      (t) => t.installmentExpenseId,
    );
    expect(firstInstallment.map((t) => Number(t.amount))).toEqual([33.34]);

    const list = await http(app)
      .get('/installment-expenses')
      .set(bearer(token))
      .expect(200);
    expect(list.body).toHaveLength(1);
    expect((list.body as object[])[0]).not.toHaveProperty('transactions');

    expect((await transactionsOf(currentPeriodId))[0]).toMatchObject({
      category: { name: 'Aluguel', parent: { name: 'Moradia' } },
      card: null,
    });

    const salaries = await http(app)
      .get('/salaries')
      .set(bearer(token))
      .expect(200);
    expect(
      (salaries.body as { periods: { id: string }[] }[])[0].periods,
    ).toContainEqual(expect.objectContaining({ id: currentPeriodId }));
  });

  it('rejeita 73 parcelas e valor com 3 casas', async () => {
    await http(app)
      .post('/installment-expenses')
      .set(bearer(token))
      .send({
        description: 'Muito longo',
        totalAmount: 730,
        installmentAmount: 10,
        totalInstallments: 73,
        paymentMethod: 'BOLETO',
        purchaseDate: todayIso,
        categoryId,
      })
      .expect(400);
    await http(app)
      .post('/transactions')
      .set(bearer(token))
      .send({
        amount: 1.005,
        description: 'x',
        transactionDate: todayIso,
        categoryId,
        type: 'PIX',
      })
      .expect(400);
  });
});
