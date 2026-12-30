import { z } from 'zod';

export const resetPasswordParamsSchema = z.object({
  token: z.string(),
});

export const resetPasswordBodySchema = z.object({
  password: z.string().min(6, 'Password must be atleast 6 characters long'),
});

