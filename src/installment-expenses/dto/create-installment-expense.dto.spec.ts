import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateInstallmentExpenseDto } from './create-installment-expense.dto';

const errorsFor = (overrides: Record<string, unknown>) =>
  validateSync(
    plainToInstance(CreateInstallmentExpenseDto, {
      description: 'Notebook',
      totalAmount: 711.55,
      installmentAmount: 71.155,
      totalInstallments: 10,
      paymentMethod: 'BOLETO',
      purchaseDate: '2025-07-07',
      categoryId: '0198f1b2-7c4a-7d3e-8f00-123456789abc',
      ...overrides,
    }),
  ).map((error) => error.property);

describe('CreateInstallmentExpenseDto', () => {
  it('aceita payload valido com installmentAmount fracionado', () => {
    expect(errorsFor({})).toEqual([]);
  });

  it.each([
    ['totalInstallments', 73],
    ['totalAmount', 10.001],
    ['totalAmount', 10_000_000_000],
    ['description', 'a'.repeat(256)],
  ])('rejeita %s = %p', (property, value) => {
    expect(errorsFor({ [property]: value })).toEqual([property]);
  });
});
