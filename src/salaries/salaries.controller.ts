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
import { CreateSalaryDto } from './dto/create-salary.dto';
import { CreateSalaryService } from './services/create-salary.service';
import { DeleteSalaryService } from './services/delete-salary.service';
import { FindAllSalariesService } from './services/find-all-salaries.service';
import { FindCurrentSalaryService } from './services/find-current-salary.service';

@UseGuards(JwtGuard)
@Controller('salaries')
export class SalariesController {
  constructor(
    private readonly createSalaryService: CreateSalaryService,
    private readonly deleteSalaryService: DeleteSalaryService,
    private readonly findAllSalariesService: FindAllSalariesService,
    private readonly findCurrentSalaryService: FindCurrentSalaryService,
  ) {}

  @Post()
  @Throttle(WRITE_RATE_LIMIT)
  create(@CurrentUserId() userId: string, @Body() dto: CreateSalaryDto) {
    return this.createSalaryService.createSalary(userId, dto);
  }

  @Get()
  @Throttle(READ_RATE_LIMIT)
  findAll(@CurrentUserId() userId: string) {
    return this.findAllSalariesService.findAllSalaries(userId);
  }

  @Get('current')
  @Throttle(READ_RATE_LIMIT)
  findCurrent(@CurrentUserId() userId: string) {
    return this.findCurrentSalaryService.findCurrentSalary(userId);
  }

  @Delete(':id')
  @Throttle(WRITE_RATE_LIMIT)
  delete(
    @CurrentUserId() userId: string,
    @Param('id', ParseUUIDPipe) salaryId: string,
  ) {
    return this.deleteSalaryService.deleteSalary(userId, salaryId);
  }
}
