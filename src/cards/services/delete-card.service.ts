import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DeleteCardService {
  constructor(private readonly prisma: PrismaService) {}

  deleteCard = async (userId: string, cardId: string) => {
    const card = await this.prisma.card.findFirst({
      where: {
        id: cardId,
        userId,
      },
    });

    if (!card) {
      throw new NotFoundException('Cartão não encontrado.');
    }

    const transaction = await this.prisma.transaction.findFirst({
      where: {
        cardId: card.id,
      },
      select: {
        id: true,
      },
    });

    if (transaction) {
      throw new BadRequestException(
        'Não é permitido deletar cartão com transações vinculadas.',
      );
    }

    const [fixedExpense, installmentExpense] = await Promise.all([
      this.prisma.fixedExpense.findFirst({
        where: { cardId: card.id },
        select: { id: true },
      }),
      this.prisma.installmentExpense.findFirst({
        where: { cardId: card.id },
        select: { id: true },
      }),
    ]);

    if (fixedExpense || installmentExpense) {
      throw new BadRequestException(
        'Não é permitido deletar cartão vinculado a gasto fixo ou parcelado.',
      );
    }

    return this.prisma.card.delete({
      where: { id: card.id },
    });
  };
}
