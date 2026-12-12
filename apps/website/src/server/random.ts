/** Tirages au hasard de la banque de photos (ADR 0020), sans dépendance : testables seuls. */

/** Mélange de Fisher-Yates (copie). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

/**
 * Une suite de `count` éléments tirés au hasard : chacun passe une fois avant qu'un autre tour
 * commence, et un tour ne recommence jamais par le dernier élément du précédent.
 */
export function deal<T>(
  items: readonly T[],
  count: number,
  random: () => number = Math.random,
): T[] {
  if (items.length === 0) return [];
  const out: T[] = [];
  while (out.length < count) {
    const round = shuffle(items, random);
    if (items.length > 1 && round[0] === out.at(-1)) round.push(round.shift() as T);
    out.push(...round);
  }
  return out.slice(0, count);
}
