import 'server-only';
import { createDatabase, type DatabaseConnection } from '@carter-family/database';
import { z } from 'zod';

const databaseUrlSchema = z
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
  );

let database: DatabaseConnection | null | undefined;

/** Connexion partagée, créée au premier besoin ; null si DATABASE_URL est absente. */
export function getDatabase(): DatabaseConnection | null {
  if (database !== undefined) return database;
  const parsed = databaseUrlSchema.safeParse(process.env.DATABASE_URL);
  // Ne jamais inclure la valeur reçue : elle contient le mot de passe.
  if (!parsed.success) throw new Error('Invalid DATABASE_URL configuration');
  const pool = z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .catch(5)
    .parse(process.env.DATABASE_POOL_MAX ?? 5);
  database = parsed.data ? createDatabase(parsed.data, { maxConnections: pool }) : null;
  return database;
}
