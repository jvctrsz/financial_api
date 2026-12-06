import { ExecutionContext } from '@nestjs/common';
import { getCurrentUserId } from './current-user-id.decorator';

describe('CurrentUserId', () => {
  it('usa apenas o id do usuario autenticado, ignorando query, body e params', () => {
    const request = {
      user: { id: 'user-1' },
      query: { userId: 'user-2' },
      body: { userId: 'user-3' },
      params: { userId: 'user-4' },
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    expect(getCurrentUserId(undefined, context)).toBe('user-1');
  });
});
