import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const getCurrentUserId = (
  _data: unknown,
  context: ExecutionContext,
): string =>
  context.switchToHttp().getRequest<Request & { user: { id: string } }>().user
    .id;

export const CurrentUserId = createParamDecorator(getCurrentUserId);
