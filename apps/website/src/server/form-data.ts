import { z } from 'zod';

/** Lecture des formulaires : chaque valeur est validée ici, à la frontière. */
export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === 'string' ? value : '';
}

export function fields(formData: FormData, name: string): string[] {
  return formData.getAll(name).filter((v): v is string => typeof v === 'string');
}

export const idSchema = z.string().min(1).max(64);
export const text = (max: number) => z.string().trim().max(max);
/** Entier positif ou nul, dollars ou quantités (borné pour rester lisible). */
export const amountSchema = z.coerce.number().int().min(0).max(1_000_000_000);
export const quantitySchema = z.coerce.number().int().min(1).max(1_000_000);

/** Téléphone en jeu. */
export const phoneSchema = text(20).regex(
  /^[0-9 +-]*$/,
  'Téléphone : chiffres, espaces et tirets seulement.',
);

/** Champ facultatif : vide = null. */
export function optionalInt(value: string, max = 1_000_000_000): number | null {
  if (value.trim() === '') return null;
  const parsed = z.coerce.number().int().min(0).max(max).safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Formulaire invalide.';
}
