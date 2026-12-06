import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DeleteCategoryService {
  constructor(private readonly prisma: PrismaService) {}

  deleteCategory = async (userId: string, categoryId: string) => {
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        userId,
        deletedAt: null,
      },
      include: {
        children: {
          where: {
            deletedAt: null,
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Categoria não encontrada.');
    }

    if (category.parentId === null && category.children.length > 0) {
      throw new BadRequestException(
        'Não é permitido deletar categoria raiz com subcategorias.',
      );
    }

    if (category.parentId !== null) {
      const transaction = await this.prisma.transaction.findFirst({
        where: {
          categoryId: category.id,
          deletedAt: null,
        },
        select: {
          id: true,
        },
      });

      if (transaction) {
        throw new BadRequestException(
          'Não é permitido deletar subcategoria com transações vinculadas.',
        );
      }

      const activeExpenseWhere = { categoryId: category.id, deletedAt: null };
      const [fixedExpense, installmentExpense] = await Promise.all([
        this.prisma.fixedExpense.findFirst({
          where: activeExpenseWhere,
          select: { id: true },
        }),
        this.prisma.installmentExpense.findFirst({
          where: activeExpenseWhere,
          select: { id: true },
        }),
      ]);

      if (fixedExpense || installmentExpense) {
        throw new BadRequestException(
          'Não é permitido deletar subcategoria usada por gasto fixo ou parcelado ativo.',
        );
      }
    }

    return this.prisma.category.update({
      where: { id: category.id },
      data: { deletedAt: new Date() },
    });
  };
}
