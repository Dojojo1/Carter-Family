/** Clé de mémorisation de la dernière lecture de l'introduction (date, en millisecondes). */
export const INTRO_KEY = "carter-family:intro-seen";

/**
 * Durée, en minutes, pendant laquelle l'introduction n'est pas rejouée après avoir été vue.
 *  - 0   : l'introduction est jouée à chaque ouverture ou rechargement du site (réglage actuel).
 *  - 720 : une fois toutes les 12 heures par visiteur (recommandé en production pour ne pas l'imposer).
 * `?intro` à la fin de l'adresse la rejoue toujours.
 */
export const INTRO_MEMORY_MINUTES = 0;

export function hasSeenIntro(): boolean {
  if (INTRO_MEMORY_MINUTES <= 0) return false;
  try {
    if (new URLSearchParams(window.location.search).has("intro")) return false;
    const seenAt = Number(localStorage.getItem(INTRO_KEY));
    return seenAt > 0 && Date.now() - seenAt < INTRO_MEMORY_MINUTES * 60_000;
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_KEY, String(Date.now()));
  } catch {
    /* stockage indisponible : l'introduction sera simplement rejouée */
  }
}
