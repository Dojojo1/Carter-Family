import { z } from 'zod';

export const USERNAME_RULE = 'Nom de connexion : 2 à 80 caractères.';

/**
 * Nom de connexion tiré d'un nom (ADR 0017) : sans accents, en minuscules, espaces en trop
 * retirés. « Léon  Carter » et « leon carter » donnent le même compte.
 */
export function loginName(name: string) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

export const usernameSchema = z
  .string()
  .transform(loginName)
  .pipe(z.string().min(2, USERNAME_RULE).max(80, USERNAME_RULE));
