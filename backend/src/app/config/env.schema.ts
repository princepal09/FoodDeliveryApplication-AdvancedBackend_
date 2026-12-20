import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  PORT: z.coerce.number(),
  FRONTEND_URL: z.string(),
  DATABASE_URL: z.string(),
  TEST_DATABASE_URL: z.string(),
  REDIS_PORT: z.coerce.number(),
  REDIS_HOST: z.string(),
  CACHE_PREFIX: z.string(),
  CACHE_VERSION: z.string(),
  APP_NAME: z.string(),
  TRUST_PROXY: z.coerce.string(),
  REQUEST_TIMEOUT: z.string(),
  GLOBAL_RATE_LIMIT_WINDOW: z.coerce.number(),
  GLOBAL_RATE_LIMIT_MAX: z.coerce.number(),
  LOGIN_USER_RATE_LIMIT_WINDOW: z.coerce.number(),
  LOGIN_USER_RATE_LIMIT_MAX: z.coerce.number(),
  REGISTER_USER_RATE_LIMIT_WINDOW: z.coerce.number(),
  REGISTER_USER_RATE_LIMIT_MAX: z.coerce.number(),
  FORGOT_PASSWORD_RATE_LIMIT_WINDOW: z.coerce.number(),
  FORGOT_PASSWORD_RATE_LIMIT_MAX: z.coerce.number(),
  RESET_PASSWORD_RATE_LIMIT_WINDOW: z.coerce.number(),
  RESET_PASSWORD_RATE_LIMIT_MAX: z.coerce.number(),
  REFRESH_TOKEN_RATE_LIMIT_WINDOW: z.coerce.number(),
  REFRESH_TOKEN_RATE_LIMIT_MAX: z.coerce.number(),
  VERIFY_EMAIL_RATE_LIMIT_WINDOW: z.coerce.number(),
  VERIFY_EMAIL_RATE_LIMIT_MAX: z.coerce.number(),
  SALT_ROUNDS: z.coerce.number()
  
});

export type Env = z.infer<typeof envSchema>;
