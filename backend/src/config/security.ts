const DEVELOPMENT_JWT_SECRET = 'development-only-jwt-secret';

export const isProduction = () => process.env.NODE_ENV === 'production';

export const getRequiredEnv = (name: string, fallback?: string) => {
  const value = process.env[name]?.trim();
  if (value) return value;

  if (isProduction()) {
    throw new Error(`${name} must be configured in production`);
  }

  return fallback ?? '';
};

export const getJwtSecret = () => getRequiredEnv('JWT_SECRET', DEVELOPMENT_JWT_SECRET);

export const getAllowedCorsOrigins = () => {
  const value = process.env.CORS_ORIGIN?.trim() || process.env.FRONTEND_ORIGIN?.trim() || '';

  return value
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
};
