import { BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { makePrisma, MockPrismaService } from '../test-utils/mock-prisma';
import { CreateCardService } from './create-card.service';

describe('CreateCardService', () => {
  let prisma: MockPrismaService;
  let service: CreateCardService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new CreateCardService(prisma as unknown as PrismaService);
  });

  it('deve criar cartão com userId autenticado', async () => {
    const card = {
      id: 'card-1',
      userId: 'user-1',
      name: 'Nubank',
      closingDay: 6,
    };

    prisma.card.create.mockResolvedValue(card);

    await expect(
      service.createCard('user-1', { name: 'Nubank', closingDay: 6 }),
    ).resolves.toBe(card);

    expect(prisma.card.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        name: 'Nubank',
        closingDay: 6,
        isDefault: true,
      },
    });
  });

  it('não deve usar userId vindo do body', async () => {
    prisma.card.create.mockResolvedValue({ id: 'card-1' });

    await service.createCard('user-1', {
      name: 'Nubank',
      closingDay: 6,
      userId: 'user-2',
    } as never);

    expect(prisma.card.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        name: 'Nubank',
        closingDay: 6,
        isDefault: true,
      },
    });
  });

  it('deve rejeitar closingDay menor que 1', async () => {
    await expect(
      service.createCard('user-1', { name: 'Nubank', closingDay: 0 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve rejeitar closingDay maior que 31', async () => {
    await expect(
      service.createCard('user-1', { name: 'Nubank', closingDay: 32 }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve criar como nao padrao quando o usuario ja tiver cartoes', async () => {
    prisma.card.count.mockResolvedValue(1);
    prisma.card.create.mockResolvedValue({ id: 'card-2' });

    await service.createCard('user-1', { name: 'Inter', closingDay: 10 });

    expect(prisma.card.count).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
    });
    expect(prisma.card.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ isDefault: false }) as unknown,
    });
  });

  it('deve travar os cartoes do usuario antes de contar', async () => {
    prisma.card.create.mockResolvedValue({ id: 'card-1' });

    await service.createCard('user-1', { name: 'Nubank', closingDay: 6 });

    const [[lockSql]] = prisma.$executeRaw.mock.calls as [[string[]]];
    expect(lockSql.join('?')).toContain('pg_advisory_xact_lock');
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.card.count.mock.invocationCallOrder[0],
    );
  });
});
