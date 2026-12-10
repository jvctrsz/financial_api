export const getRefreshTokenCookieOptions = (
  crossSite = process.env.COOKIE_CROSS_SITE !== 'false',
) => ({
  httpOnly: true,
  path: '/auth',
  partitioned: crossSite,
  sameSite: crossSite ? ('none' as const) : ('lax' as const),
  secure: crossSite,
});
