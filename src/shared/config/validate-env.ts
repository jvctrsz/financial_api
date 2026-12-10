const MIN_JWT_SECRET_LENGTH = 32;

export const validateEnv = (config: Record<string, unknown>) => {
  const accessSecret = config.JWT_ACCESS_SECRET;
  const refreshSecret = config.JWT_REFRESH_SECRET;

  for (const [key, secret] of [
    ['JWT_ACCESS_SECRET', accessSecret],
    ['JWT_REFRESH_SECRET', refreshSecret],
  ] as const) {
    if (typeof secret !== 'string' || secret.length < MIN_JWT_SECRET_LENGTH) {
      throw new Error(
        `${key} must have at least ${MIN_JWT_SECRET_LENGTH} characters`,
      );
    }
  }

  if (accessSecret === refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }

  if (
    config.COOKIE_CROSS_SITE !== undefined &&
    !['', 'true', 'false'].includes(config.COOKIE_CROSS_SITE as string)
  ) {
    throw new Error('COOKIE_CROSS_SITE must be true or false');
  }

  return config;
};
