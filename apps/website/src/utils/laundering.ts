/** Argent propre attendu d'un blanchiment pour un taux rendu (en pour cent). */
export function cleanFromRate(dirty: number, rate: number): number {
  return Math.round((dirty * rate) / 100);
}
