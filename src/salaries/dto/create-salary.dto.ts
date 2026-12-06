import { IsDateString, IsNumber, Max, Min } from 'class-validator';
import {
  MAX_MONEY_AMOUNT,
  MONEY_DECIMALS,
} from '../../shared/constants/validation.constants';

export class CreateSalaryDto {
  @IsNumber(MONEY_DECIMALS)
  @Min(0.01)
  @Max(MAX_MONEY_AMOUNT)
  amount: number;

  @IsDateString()
  paidAt: string;
}
