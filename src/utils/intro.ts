/** Clé de mémorisation : l'introduction n'est imposée qu'à la première visite. */
export const INTRO_KEY = "carter-family:intro-seen";

export function hasSeenIntro(): boolean {
  try {
    // ?intro permet de forcer la relecture (ex. /?intro)
    if (new URLSearchParams(window.location.search).has("intro")) return false;
    return localStorage.getItem(INTRO_KEY) === "1";
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  try {
    localStorage.setItem(INTRO_KEY, "1");
  } catch {
    /* stockage indisponible : l'introduction sera simplement rejouée */
  }
}
