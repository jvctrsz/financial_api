import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { MAX_NAME_LENGTH } from '../../shared/constants/validation.constants';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_NAME_LENGTH)
  name: string;

  @IsOptional()
  @IsUUID()
  parentId?: string;
}
