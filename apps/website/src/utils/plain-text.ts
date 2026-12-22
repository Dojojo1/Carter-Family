/** Texte sans accents ni majuscules, pour comparer des noms écrits à la main (« Héroïne » = « heroine »). */
export const plainText = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Recherche : le texte tapé apparaît dans le nom, accents et majuscules ignorés (« hero » trouve « Héroïne »). */
export const matchesSearch = (name: string, query: string) =>
  plainText(name).includes(plainText(query).trim());
