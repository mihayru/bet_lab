import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const EnvSchema = z.object({
  BASE_URL: z.url().default('http://localhost:3000'),
  CI: z.stringbool().default(false),
  SKIP_WEB_SERVER: z.stringbool().default(false),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type Env = z.infer<typeof EnvSchema>;

/** Validated once at startup: a typo in .env fails the run immediately, not halfway through. */
export const env: Env = EnvSchema.parse(process.env);
