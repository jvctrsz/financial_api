import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { FindAllTransactionsQueryDto } from './dto/find-all-transactions-query.dto';
import { CreateTransactionService } from './services/create-transaction.service';
import { DeleteTransactionService } from './services/delete-transaction.service';
import { FindAllTransactionsService } from './services/find-all-transactions.service';
import { PayTransactionService } from './services/pay-transaction.service';

@UseGuards(JwtGuard)
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransactionService: CreateTransactionService,
    private readonly findAllTransactionsService: FindAllTransactionsService,
    private readonly deleteTransactionService: DeleteTransactionService,
    private readonly payTransactionService: PayTransactionService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateTransactionDto) {
    return this.createTransactionService.createTransaction(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(
    @CurrentUserId() userId: string,
    @Query() query: FindAllTransactionsQueryDto,
  ) {
    return this.findAllTransactionsService.findAllTransactions(userId, query);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) transactionId: string,
  ) {
    return this.deleteTransactionService.deleteTransaction(
      userId,
      transactionId,
    );
  }

  @Patch(':id/pay')
  @Throttle(WRITE_RATE_LIMIT)
  pay(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) transactionId: string,
  ) {
    return this.payTransactionService.payTransaction(userId, transactionId);
  }
}
