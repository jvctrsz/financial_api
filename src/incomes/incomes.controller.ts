import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CurrentUserId } from '../shared/decorators/current-user-id.decorator';
import {
  READ_RATE_LIMIT,
  WRITE_RATE_LIMIT,
} from '../shared/constants/rate-limit.constants';
import { CreateIncomeDto } from './dto/create-income.dto';
import { CreateIncomeService } from './services/create-income.service';
import { DeleteIncomeService } from './services/delete-income.service';
import { FindIncomesByMonthService } from './services/find-incomes-by-month.service';

@UseGuards(JwtGuard)
@Controller('incomes')
export class IncomesController {
  constructor(
    private readonly createIncomeService: CreateIncomeService,
    private readonly findIncomesByMonthService: FindIncomesByMonthService,
    private readonly deleteIncomeService: DeleteIncomeService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateIncomeDto) {
    return this.createIncomeService.createIncome(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findByMonth(@CurrentUserId() userId: string, @Query('month') month?: string) {
    return this.findIncomesByMonthService.findIncomesByMonth(userId, month);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) incomeId: string,
  ) {
    return this.deleteIncomeService.deleteIncome(userId, incomeId);
  }
}
