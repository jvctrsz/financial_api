import { ArgumentsHost, HttpException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaExceptionFilter } from './prisma-exception.filter';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('boom', {
    code,
    clientVersion: 'test',
  });

describe('PrismaExceptionFilter', () => {
  const host = {} as ArgumentsHost;
  let filter: PrismaExceptionFilter;
  let parentCatch: jest.SpyInstance;

  beforeEach(() => {
    filter = new PrismaExceptionFilter();
    parentCatch = jest
      .spyOn(Object.getPrototypeOf(PrismaExceptionFilter.prototype), 'catch')
      .mockImplementation(() => undefined);
  });

  afterEach(() => parentCatch.mockRestore());

  it.each([
    ['P2002', 409],
    ['P2003', 409],
    ['P2020', 400],
    ['P2023', 400],
    ['P2025', 404],
  ])('maps %s to %i', (code, status) => {
    filter.catch(prismaError(code), host);

    const [[exception]] = parentCatch.mock.calls as [[HttpException]];
    expect(exception).toBeInstanceOf(HttpException);
    expect(exception.getStatus()).toBe(status);
  });

  it('passes unknown codes through untouched', () => {
    const error = prismaError('P9999');

    filter.catch(error, host);

    expect(parentCatch).toHaveBeenCalledWith(error, host);
  });
});
