import type { Placeholder } from './agenda-message';

/** Textes par défaut du bouton de recrutement et des messages d'arrivée et de départ (ADR 0035). */
export const RECRUITMENT_DEFAULTS = {
  recruitPanelTitle: '📋 Recrutement Famille Carter',
  recruitPanelBody:
    'Tu veux rejoindre la famille ? Clique sur le bouton et remplis le formulaire : un salon privé s’ouvre ensuite avec les recruteurs.',
  welcomeTitle: '👋 Bienvenue',
  welcomeBody: 'Bienvenue {membre} sur le serveur de la Famille Carter !',
  goodbyeTitle: 'Au revoir',
  goodbyeBody: '{nom} a quitté le serveur.',
} as const;

export const GREETING_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'membre', help: 'mention de la personne' },
  { key: 'nom', help: 'son nom Discord' },
];
