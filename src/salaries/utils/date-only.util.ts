import { BadRequestException } from '@nestjs/common';

export const parseDateOnly = (value: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match
    ? new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]))
    : null;

  if (!date || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(
      'Informe uma data válida no formato YYYY-MM-DD.',
    );
  }

  return date;
};

export const firstDayOfUtcMonth = (date: Date): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

export const subUtcDateOnlyDays = (date: Date, days: number): Date =>
  new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() - days,
    ),
  );

const saoPauloDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
});

export const todayAsUtcDateOnly = (): Date =>
  parseDateOnly(saoPauloDateFormatter.format(new Date()));

export const toUtcDateOnly = (date: Date): Date =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
