import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_MONEY_AMOUNT,
  MONEY_DECIMALS,
} from '../../shared/constants/validation.constants';

export class CreateIncomeDto {
  @IsNumber(MONEY_DECIMALS)
  @Min(0.01)
  @Max(MAX_MONEY_AMOUNT)
  amount: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_DESCRIPTION_LENGTH)
  description: string;

  @IsDateString()
  month: string;

  @IsOptional()
  @IsBoolean()
  includeInBalance?: boolean;
}
