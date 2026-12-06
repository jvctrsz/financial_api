import { BadRequestException } from '@nestjs/common';
import { parseDateOnly, todayAsUtcDateOnly } from './date-only.util';

describe('parseDateOnly', () => {
  it('converte YYYY-MM-DD para meia-noite UTC', () => {
    expect(parseDateOnly('2026-02-28')).toEqual(
      new Date('2026-02-28T00:00:00.000Z'),
    );
  });

  it.each(['2026-02-31', '2026-13-01', '2026-01-01T10:00:00Z', '2026-1-5', ''])(
    'rejeita %p com 400',
    (value) => {
      expect(() => parseDateOnly(value)).toThrow(BadRequestException);
    },
  );
});

describe('todayAsUtcDateOnly', () => {
  afterEach(() => jest.useRealTimers());

  it.each([
    ['2026-01-01T02:00:00.000Z', '2025-12-31'],
    ['2026-01-01T03:00:00.000Z', '2026-01-01'],
    ['2026-07-07T12:00:00.000Z', '2026-07-07'],
  ])('em %s retorna o dia %s de Sao Paulo', (now, expected) => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(now));

    expect(todayAsUtcDateOnly()).toEqual(new Date(`${expected}T00:00:00.000Z`));
  });
});
