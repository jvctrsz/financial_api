import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_NAME_LENGTH } from '../../shared/constants/validation.constants';

export class CreateCardDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name: string;

  @IsInt()
  @Min(1)
  @Max(31)
  closingDay: number;
}
