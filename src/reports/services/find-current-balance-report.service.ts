import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { todayAsUtcDateOnly } from '../../salaries/utils/date-only.util';
import {
  buildAsideExpensePeriodWhere,
  formatDateOnly,
  fromCents,
  toCents,
} from './report-utils';

type CurrentPeriodWithSalary = {
  id: string;
  startedAt: Date;
  endedAt: Date | null;
  referenceMonth: Date;
  salary?: {
    amount: unknown;
  } | null;
};

@Injectable()
export class FindCurrentBalanceReportService {
  constructor(private readonly prisma: PrismaService) {}

  findCurrentBalance = async (userId: string) => {
    const today = todayAsUtcDateOnly();

    const currentPeriod = (await this.prisma.salaryPeriod.findFirst({
      where: {
        userId,
        startedAt: {
          lte: today,
        },
        OR: [
          {
            endedAt: {
              gte: today,
            },
          },
          {
            endedAt: null,
          },
        ],
      },
      include: {
        salary: true,
      },
      orderBy: {
        startedAt: 'desc',
      },
    })) as CurrentPeriodWithSalary | null;

    // Estado normal de conta nova: o front usa o code para mostrar o onboarding.
    if (!currentPeriod) {
      throw new NotFoundException({
        statusCode: 404,
        code: 'NO_SALARY_PERIOD',
        message:
          'Nenhum período financeiro encontrado. Cadastre um salário antes de consultar o saldo.',
      });
    }

    if (!currentPeriod.salary) {
      throw new BadRequestException(
        'Salário do período financeiro não encontrado.',
      );
    }

    const [transactions, incomes, asideExpenses] = await Promise.all([
      this.prisma.transaction.aggregate({
        where: {
          userId,
          periodId: currentPeriod.id,
          deletedAt: null,
        },
        _sum: {
          amount: true,
        },
      }),
      this.prisma.income.aggregate({
        where: {
          userId,
          month: currentPeriod.referenceMonth,
          includeInBalance: true,
          deletedAt: null,
        },
        _sum: {
          amount: true,
        },
      }),
      this.prisma.asideExpense.aggregate({
        where: buildAsideExpensePeriodWhere(
          userId,
          currentPeriod.referenceMonth,
        ),
        _sum: {
          amount: true,
        },
      }),
    ]);

    const availableCents =
      toCents(currentPeriod.salary.amount) +
      toCents(incomes._sum.amount) -
      toCents(transactions._sum.amount) -
      toCents(asideExpenses._sum.amount);

    return {
      available: fromCents(availableCents),
      periodId: currentPeriod.id,
      periodStart: formatDateOnly(currentPeriod.startedAt),
      periodEnd: currentPeriod.endedAt
        ? formatDateOnly(currentPeriod.endedAt)
        : null,
    };
  };
}
