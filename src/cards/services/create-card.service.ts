import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { lockUserScope } from '../../shared/helpers/user-lock.helper';
import { CreateCardDto } from '../dto/create-card.dto';
import { assertClosingDayIsValid } from './card-validation.util';

@Injectable()
export class CreateCardService {
  constructor(private readonly prisma: PrismaService) {}

  createCard = async (userId: string, dto: CreateCardDto) => {
    assertClosingDayIsValid(dto.closingDay);

    return this.prisma.$transaction(async (tx) => {
      await lockUserScope(tx, 'cards', userId);
      const existingCards = await tx.card.count({ where: { userId } });

      return tx.card.create({
        data: {
          userId,
          name: dto.name,
          closingDay: dto.closingDay,
          isDefault: existingCards === 0,
        },
      });
    });
  };
}
