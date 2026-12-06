import { InstallmentPaymentMethod } from '@prisma/client';
import {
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
  MAX_DESCRIPTION_LENGTH,
  MAX_INSTALLMENTS,
  MAX_MONEY_AMOUNT,
  MONEY_DECIMALS,
} from '../../shared/constants/validation.constants';

export class CreateInstallmentExpenseDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_DESCRIPTION_LENGTH)
  description: string;

  @IsNumber(MONEY_DECIMALS)
  @Min(0.01)
  @Max(MAX_MONEY_AMOUNT)
  totalAmount: number;

  @IsNumber()
  @Min(0.01)
  @Max(MAX_MONEY_AMOUNT)
  installmentAmount: number;

  @IsInt()
  @Min(1)
  @Max(MAX_INSTALLMENTS)
  totalInstallments: number;

  @IsEnum(InstallmentPaymentMethod)
  paymentMethod: InstallmentPaymentMethod;

  @IsDateString()
  purchaseDate: string;

  @IsUUID()
  categoryId: string;

  @IsOptional()
  @IsUUID()
  cardId?: string;
}
