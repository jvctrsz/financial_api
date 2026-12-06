import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { NormalizeEmail } from '../../shared/decorators/normalize-email.decorator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @NormalizeEmail()
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
