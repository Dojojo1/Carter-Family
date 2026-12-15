/** Réponse d'une action de formulaire de la gestion, affichée par `ActionForm`. */
export type FormState =
  { error?: string; password?: string; ok?: boolean; username?: string; id?: string } | undefined;
