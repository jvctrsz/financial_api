import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/guards/jwt.guard';
import { CurrentUserId } from '../shared/decorators/current-user-id.decorator';
import {
  READ_RATE_LIMIT,
  WRITE_RATE_LIMIT,
} from '../shared/constants/rate-limit.constants';
import { UpdateUserDto } from './dto/update-user.dto';
import { FindMeUserService } from './services/find-me-user.service';
import { UpdateUserService } from './services/update-user.service';

@UseGuards(JwtGuard)
@Controller('users')
export class UsersController {
  constructor(
    private readonly findMeUserService: FindMeUserService,
    private readonly updateUserService: UpdateUserService,
  ) {}

  @Get('me')
  @Throttle(READ_RATE_LIMIT)
  findMe(@CurrentUserId() userId: string) {
    return this.findMeUserService.findMe(userId);
  }

  @Patch('me')
  @Throttle(WRITE_RATE_LIMIT)
  updateMe(@CurrentUserId() userId: string, @Body() dto: UpdateUserDto) {
    return this.updateUserService.updateUser(userId, dto);
  }
}
