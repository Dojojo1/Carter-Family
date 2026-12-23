import type { Placeholder } from './agenda-message';

/** Textes par défaut du bouton de recrutement et des messages d'arrivée et de départ (ADR 0035). */
export const RECRUITMENT_DEFAULTS = {
  recruitPanelTitle: '📋 Recrutement Famille Carter',
  recruitButtonLabel: 'Candidater',
  recruitButtonStyle: '1',
  recruitPanelBody:
    'Tu veux rejoindre la famille ? Clique sur le bouton et remplis le formulaire : un salon privé s’ouvre ensuite avec les recruteurs.',
  welcomeTitle: 'Ho ! Un nouveau membre !',
  welcomeCardTitle: 'Bienvenue',
  welcomeCardText: '{nom}, la famille Carter te souhaite la bienvenue',
  goodbyeTitle: 'Un membre nous quitte',
  goodbyeCardTitle: 'Au revoir',
  goodbyeCardText: '{nom} a quitté le serveur',
  greetingCardFooter: 'Carter Family',
} as const;

/** Couleurs de bouton permises par Discord, avec leur numéro. */
export const BUTTON_STYLES = [
  { value: '1', label: 'Bleu' },
  { value: '2', label: 'Gris' },
  { value: '3', label: 'Vert' },
  { value: '4', label: 'Rouge' },
];

export const GREETING_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'nom', help: 'nom Discord de la personne' },
];
