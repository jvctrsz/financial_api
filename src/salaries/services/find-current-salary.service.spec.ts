import { FindCurrentSalaryByDateService } from './find-current-salary-by-date.service';
import { FindCurrentSalaryService } from './find-current-salary.service';

describe('FindCurrentSalaryService', () => {
  afterEach(() => jest.useRealTimers());

  it('deve buscar o salario vigente na data de hoje em Sao Paulo', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T02:00:00.000Z'));
    const salary = { id: 'salary-1' };
    const byDate = {
      findCurrentSalaryByDate: jest.fn().mockResolvedValue(salary),
    };
    const service = new FindCurrentSalaryService(
      byDate as unknown as FindCurrentSalaryByDateService,
    );

    await expect(service.findCurrentSalary('user-1')).resolves.toBe(salary);

    expect(byDate.findCurrentSalaryByDate).toHaveBeenCalledWith(
      'user-1',
      new Date('2025-12-31T00:00:00.000Z'),
    );
  });
});
