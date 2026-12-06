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

  return config;
};
