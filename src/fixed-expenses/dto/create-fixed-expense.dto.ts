import { TransactionType } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  MAX_MONEY_AMOUNT,
  MAX_NAME_LENGTH,
  MONEY_DECIMALS,
} from '../../shared/constants/validation.constants';

export class CreateFixedExpenseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name: string;

  @IsNumber(MONEY_DECIMALS)
  @Min(0.01)
  @Max(MAX_MONEY_AMOUNT)
  amount: number;

  @IsUUID()
  categoryId: string;

  @IsEnum(TransactionType)
  paymentMethod: TransactionType;

  @IsInt()
  @Min(1)
  @Max(31)
  chargeDay: number;

  @IsOptional()
  @IsUUID()
  cardId?: string;

  @IsOptional()
  @IsDateString()
  endMonth?: string;

  @IsOptional()
  @IsBoolean()
  startInCurrentPeriod?: boolean;
}
