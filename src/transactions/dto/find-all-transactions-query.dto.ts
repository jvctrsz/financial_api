import { IsOptional, IsUUID, Matches } from 'class-validator';
import { YEAR_MONTH_REGEX } from '../../shared/constants/validation.constants';

export class FindAllTransactionsQueryDto {
  @IsOptional()
  @IsUUID()
  periodId?: string;

  @IsOptional()
  @Matches(YEAR_MONTH_REGEX)
  billingMonth?: string;
}
