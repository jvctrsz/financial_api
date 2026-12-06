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
import { CreateFixedExpenseDto } from './dto/create-fixed-expense.dto';
import { CreateFixedExpenseService } from './services/create-fixed-expense.service';
import { DeleteFixedExpenseService } from './services/delete-fixed-expense.service';
import { FindAllFixedExpensesService } from './services/find-all-fixed-expenses.service';

@UseGuards(JwtGuard)
@Controller('fixed-expenses')
export class FixedExpensesController {
  constructor(
    private readonly createFixedExpenseService: CreateFixedExpenseService,
    private readonly findAllFixedExpensesService: FindAllFixedExpensesService,
    private readonly deleteFixedExpenseService: DeleteFixedExpenseService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateFixedExpenseDto) {
    return this.createFixedExpenseService.createFixedExpense(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllFixedExpensesService.findAllFixedExpenses(userId);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) fixedExpenseId: string,
  ) {
    return this.deleteFixedExpenseService.deleteFixedExpense(
      userId,
      fixedExpenseId,
    );
  }
}
