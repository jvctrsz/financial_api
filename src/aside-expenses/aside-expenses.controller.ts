import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { CreateAsideExpenseDto } from './dto/create-aside-expense.dto';
import { FinishAsideExpenseDto } from './dto/finish-aside-expense.dto';
import { CreateAsideExpenseService } from './services/create-aside-expense.service';
import { DeleteAsideExpenseService } from './services/delete-aside-expense.service';
import { FindAllAsideExpensesService } from './services/find-all-aside-expenses.service';
import { FinishAsideExpenseService } from './services/finish-aside-expense.service';

@UseGuards(JwtGuard)
@Controller('aside-expenses')
export class AsideExpensesController {
  constructor(
    private readonly createAsideExpenseService: CreateAsideExpenseService,
    private readonly findAllAsideExpensesService: FindAllAsideExpensesService,
    private readonly deleteAsideExpenseService: DeleteAsideExpenseService,
    private readonly finishAsideExpenseService: FinishAsideExpenseService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateAsideExpenseDto) {
    return this.createAsideExpenseService.createAsideExpense(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllAsideExpensesService.findAllAsideExpenses(userId);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) asideExpenseId: string,
  ) {
    return this.deleteAsideExpenseService.deleteAsideExpense(
      userId,
      asideExpenseId,
    );
  }

  @Patch(':id/finish')
  @Throttle(WRITE_RATE_LIMIT)
  finish(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) asideExpenseId: string,
    @Body() dto: FinishAsideExpenseDto,
  ) {
    return this.finishAsideExpenseService.finishAsideExpense(
      userId,
      asideExpenseId,
      dto,
    );
  }
}
