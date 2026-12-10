import { getRefreshTokenCookieOptions } from './refresh-token-cookie.util';

describe('getRefreshTokenCookieOptions', () => {
  const previous = process.env.COOKIE_CROSS_SITE;

  afterEach(() => {
    if (previous === undefined) delete process.env.COOKIE_CROSS_SITE;
    else process.env.COOKIE_CROSS_SITE = previous;
  });

  it.each([undefined, '', 'true'])(
    'deve usar opções cross-site com COOKIE_CROSS_SITE=%p',
    (value) => {
      if (value === undefined) delete process.env.COOKIE_CROSS_SITE;
      else process.env.COOKIE_CROSS_SITE = value;

      expect(getRefreshTokenCookieOptions()).toEqual({
        httpOnly: true,
        path: '/auth',
        partitioned: true,
        sameSite: 'none',
        secure: true,
      });
    },
  );

  it('deve usar opções locais com COOKIE_CROSS_SITE=false', () => {
    process.env.COOKIE_CROSS_SITE = 'false';

    expect(getRefreshTokenCookieOptions()).toEqual({
      httpOnly: true,
      path: '/auth',
      partitioned: false,
      sameSite: 'lax',
      secure: false,
    });
  });
});
