import { INestApplication } from '@nestjs/common';
import {
  bearer,
  createE2eApp,
  createSubcategory,
  http,
  resetState,
  signUp,
} from './helpers';

describe('Isolamento entre usuários (e2e)', () => {
  let app: INestApplication;
  let ownerToken: string;
  let intruderToken: string;
  const owned: Record<string, string> = {};

  beforeAll(async () => {
    app = await createE2eApp();
    await resetState(app);
    ownerToken = (await signUp(app, 'dono@example.com')).token;
    intruderToken = (await signUp(app, 'intruso@example.com')).token;

    owned.categoryId = await createSubcategory(app, ownerToken);
    const card = await http(app)
      .post('/cards')
      .set(bearer(ownerToken))
      .send({ name: 'Nubank', closingDay: 6 })
      .expect(201);
    owned.cardId = (card.body as { id: string }).id;
    const salary = await http(app)
      .post('/salaries')
      .set(bearer(ownerToken))
      .send({ amount: 5000, paidAt: '2026-01-05' })
      .expect(201);
    owned.salaryId = (salary.body as { salary: { id: string } }).salary.id;
    owned.periodId = (salary.body as { period: { id: string } }).period.id;
    const transaction = await http(app)
      .post('/transactions')
      .set(bearer(ownerToken))
      .send({
        amount: 50,
        description: 'Aluguel',
        transactionDate: '2026-01-10',
        categoryId: owned.categoryId,
        type: 'PIX',
      })
      .expect(201);
    owned.transactionId = (transaction.body as { id: string }).id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('listagens do intruso não mostram dados do dono', async () => {
    for (const path of [
      '/cards',
      '/categories',
      '/salaries',
      `/transactions?periodId=${owned.periodId}`,
    ]) {
      const response = await http(app)
        .get(path)
        .set(bearer(intruderToken))
        .expect(200);
      expect(response.body).toEqual([]);
    }
  });

  it('intruso não lê nem altera recursos do dono', async () => {
    const attempts = [
      () => http(app).get(`/reports/period/${owned.periodId}`),
      () => http(app).delete(`/cards/${owned.cardId}`),
      () => http(app).patch(`/cards/default/${owned.cardId}`),
      () => http(app).delete(`/categories/${owned.categoryId}`),
      () => http(app).delete(`/salaries/${owned.salaryId}`),
      () => http(app).delete(`/transactions/${owned.transactionId}`),
      () => http(app).patch(`/transactions/${owned.transactionId}/pay`),
    ];

    for (const attempt of attempts) {
      const response = await attempt().set(bearer(intruderToken));
      expect([400, 404]).toContain(response.status);
    }

    await http(app)
      .post('/transactions')
      .set(bearer(intruderToken))
      .send({
        amount: 10,
        description: 'x',
        transactionDate: '2026-01-10',
        categoryId: owned.categoryId,
        type: 'PIX',
      })
      .expect(400);

    const ownerTransactions = await http(app)
      .get('/transactions')
      .query({ periodId: owned.periodId })
      .set(bearer(ownerToken))
      .expect(200);
    expect(ownerTransactions.body).toHaveLength(1);
  });

  it('id inválido e data inexistente retornam 400', async () => {
    await http(app).delete('/cards/abc').set(bearer(ownerToken)).expect(400);
    await http(app)
      .post('/transactions')
      .set(bearer(ownerToken))
      .send({
        amount: 10,
        description: 'x',
        transactionDate: '2026-02-31',
        categoryId: owned.categoryId,
        type: 'PIX',
      })
      .expect(400);
  });
});
