import { z } from 'zod';

const allowedOriginSchema = z.url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return (
    ['http:', 'https:'].includes(url.protocol) &&
    url.origin === value &&
    !url.username &&
    !url.password
  );
}, 'Chaque origine doit être une origine HTTP(S) exacte, sans chemin ni joker.');

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default('http://localhost:3000,http://localhost:3001')
    .transform((value) => value.split(',').map((origin) => origin.trim()))
    .pipe(z.array(allowedOriginSchema).min(1)),
  DATABASE_URL: z
    .string()
    .optional()
    .transform((value) => value?.trim() || undefined)
    .pipe(
      z
        .url()
        .refine(
          (value) =>
            URL.canParse(value) && ['postgres:', 'postgresql:'].includes(new URL(value).protocol),
        )
        .optional(),
    ),
  API_SERVICE_CREDENTIAL: z
    .string()
    .optional()
    .transform((value) => value || undefined)
    .pipe(z.string().min(32).optional()),
});

export type ApiConfig = z.infer<typeof environmentSchema>;

export function parseApiConfig(environment: Record<string, string | undefined>): ApiConfig {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    // Ne jamais inclure les valeurs reçues dans le message d'erreur.
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))];
    throw new Error('Configuration API invalide : ' + fields.join(', '));
  }
  return parsed.data;
}
