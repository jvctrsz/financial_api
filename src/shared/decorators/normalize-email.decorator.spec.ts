import { plainToInstance } from 'class-transformer';
import { LoginDto } from '../../auth/dto/login.dto';

describe('NormalizeEmail', () => {
  it('deve remover espacos e converter email para minusculas', () => {
    const dto = plainToInstance(LoginDto, {
      email: '  User@Example.COM ',
      password: 'password-123',
    });

    expect(dto.email).toBe('user@example.com');
  });
});
