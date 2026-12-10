import { z } from 'zod';

export const USERNAME_RULE = 'Identifiant : 3 à 32 caractères (lettres, chiffres, espaces, . _ -).';

/**
 * Identifiant d'un compte de la gestion : minuscules, espaces autorisés (« mr carter »).
 * Les espaces en trop sont retirés, comme à la connexion : « Mr  Carter » et « mr carter » sont le même compte.
 */
export const usernameSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase().replace(/\s+/g, ' '))
  .pipe(z.string().regex(/^[a-z0-9 ._-]{3,32}$/, USERNAME_RULE));
