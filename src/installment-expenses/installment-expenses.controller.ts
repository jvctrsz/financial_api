import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CurrentUserId } from '../shared/decorators/current-user-id.decorator';
import {
  READ_RATE_LIMIT,
  WRITE_RATE_LIMIT,
} from '../shared/constants/rate-limit.constants';
import { CreateInstallmentExpenseDto } from './dto/create-installment-expense.dto';
import { CreateInstallmentExpenseService } from './services/create-installment-expense.service';
import { DeleteInstallmentExpenseService } from './services/delete-installment-expense.service';
import { FindAllInstallmentExpensesService } from './services/find-all-installment-expenses.service';

@UseGuards(JwtGuard)
@Controller('installment-expenses')
export class InstallmentExpensesController {
  constructor(
    private readonly createInstallmentExpenseService: CreateInstallmentExpenseService,
    private readonly findAllInstallmentExpensesService: FindAllInstallmentExpensesService,
    private readonly deleteInstallmentExpenseService: DeleteInstallmentExpenseService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(
    @CurrentUserId() userId: string,
    @Body() dto: CreateInstallmentExpenseDto,
  ) {
    return this.createInstallmentExpenseService.createInstallmentExpense(
      userId,
      dto,
    );
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllInstallmentExpensesService.findAllInstallmentExpenses(
      userId,
    );
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) installmentExpenseId: string,
  ) {
    return this.deleteInstallmentExpenseService.deleteInstallmentExpense(
      userId,
      installmentExpenseId,
    );
  }
}
