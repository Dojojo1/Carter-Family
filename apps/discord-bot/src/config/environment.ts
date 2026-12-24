import { discordSnowflakeSchema } from '@carter-family/contracts';
import { z } from 'zod';

// Une variable vide dans .env vaut « absente ».
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const environmentSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_BASE_URL: z.url().default('http://127.0.0.1:3000'),
    API_TIMEOUT_MS: z.coerce.number().int().min(1).max(30_000).default(3_000),
    DISCORD_BOT_TOKEN: optional(z.string().min(20)),
    DISCORD_GUILD_ID: optional(discordSnowflakeSchema),
    API_SERVICE_CREDENTIAL: optional(z.string().min(32)),
    // Porte privée pour les ordres du site (ADR 0036) : fermée sans clé.
    BOT_ACTION_CREDENTIAL: optional(z.string().min(32)),
    BOT_ACTION_PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  })
  // Avec un token, le bot se connecte : il lui faut alors le serveur et la clé du site.
  .refine((env) => !env.DISCORD_BOT_TOKEN || (env.DISCORD_GUILD_ID && env.API_SERVICE_CREDENTIAL));

export function readBotEnvironment(environment: NodeJS.ProcessEnv = process.env) {
  const result = environmentSchema.safeParse(environment);
  if (!result.success) {
    // Les erreurs de parsing détaillées peuvent contenir des valeurs sensibles.
    throw new Error('Invalid bot environment configuration.');
  }
  // La forme d'origine de API_BASE_URL est imposée par createApiClient, au démarrage.
  return result.data;
}

export type BotEnvironment = ReturnType<typeof readBotEnvironment>;
