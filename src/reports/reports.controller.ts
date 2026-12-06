import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CurrentUserId } from '../shared/decorators/current-user-id.decorator';
import { READ_RATE_LIMIT } from '../shared/constants/rate-limit.constants';
import { FindBillingReportService } from './services/find-billing-report.service';
import { FindCurrentBalanceReportService } from './services/find-current-balance-report.service';
import { FindPeriodReportService } from './services/find-period-report.service';

@UseGuards(JwtGuard)
@Throttle(READ_RATE_LIMIT)
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly findCurrentBalanceReportService: FindCurrentBalanceReportService,
    private readonly findPeriodReportService: FindPeriodReportService,
    private readonly findBillingReportService: FindBillingReportService,
  ) {}

  @Get('balance')
  findCurrentBalance(@CurrentUserId() userId: string) {
    return this.findCurrentBalanceReportService.findCurrentBalance(userId);
  }

  @Get('period/:periodId')
  findPeriodReport(
    @CurrentUserId() userId: string,
    @Param('periodId', ParseUUIDPipe) periodId: string,
  ) {
    return this.findPeriodReportService.findPeriodReport(userId, periodId);
  }

  @Get('billing')
  findBillingReport(
    @CurrentUserId() userId: string,
    @Query('month') month: string,
  ) {
    return this.findBillingReportService.findBillingReport(userId, month);
  }
}
