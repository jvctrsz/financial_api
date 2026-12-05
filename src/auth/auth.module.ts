import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from '../prisma/prisma.module';
import { RedisModule } from '../redis/redis.module';
import { AuthController } from './auth.controller';
import { GenerateAuthTokensService } from './services/generate-auth-tokens.service';
import { LoginAttemptsService } from './services/login-attempts.service';
import { LoginAuthService } from './services/login-auth.service';
import { LogoutAuthService } from './services/logout-auth.service';
import { RefreshAuthService } from './services/refresh-auth.service';
import { RegisterAuthService } from './services/register-auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';

const authServices = [
  GenerateAuthTokensService,
  LoginAttemptsService,
  LoginAuthService,
  LogoutAuthService,
  RefreshAuthService,
  RegisterAuthService,
];

@Module({
  imports: [PrismaModule, RedisModule, PassportModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [...authServices, JwtStrategy],
  exports: [...authServices, JwtModule],
})
export class AuthModule {}
