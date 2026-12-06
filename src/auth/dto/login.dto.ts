import { IsEmail, IsString, MinLength } from 'class-validator';
import { NormalizeEmail } from '../../shared/decorators/normalize-email.decorator';

export class LoginDto {
  @NormalizeEmail()
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;
}
