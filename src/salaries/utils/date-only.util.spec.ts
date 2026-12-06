import { BadRequestException } from '@nestjs/common';
import { parseDateOnly } from './date-only.util';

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
