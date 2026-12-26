import { z } from 'zod';

/** Every setting comes from the environment and is checked once, at start-up. */
const schema = z.object({
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  DATABASE_FILE: z.string().min(1).default('qassa.db'),
  /** Opens the diary with the names of the customers. There is no default on purpose. */
  SHOP_KEY: z.string().min(16, 'SHOP_KEY needs at least 16 characters'),
  /** Comma separated list of web origins that may call the API. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((list) => list.split(',').map((origin) => origin.trim()).filter(Boolean)),
});

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  throw new Error(`Invalid settings:\n${z.prettifyError(result.error)}`);
}
