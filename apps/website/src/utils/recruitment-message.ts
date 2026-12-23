import type { Placeholder } from './agenda-message';

/** Textes par défaut du bouton de recrutement et des messages d'arrivée et de départ (ADR 0035). */
export const RECRUITMENT_DEFAULTS = {
  recruitPanelTitle: '📋 Recrutement Famille Carter',
  recruitButtonLabel: 'Candidater',
  recruitButtonStyle: '1',
  recruitPanelBody:
    'Tu veux rejoindre la famille ? Clique sur le bouton et remplis le formulaire : un salon privé s’ouvre ensuite avec les recruteurs.',
  welcomeTitle: 'Ho ! Un nouveau membre !',
  welcomeBody: '{membre}\n𝕷𝖆 𝖋𝖆𝖒𝖎𝖑𝖑𝖊 𝕮𝖆𝖗𝖙𝖊𝖗 𝖙𝖊 𝖘𝖔𝖚𝖍𝖆𝖎𝖙𝖊 𝖑𝖆 𝖇𝖎𝖊𝖓𝖛𝖊𝖓𝖚𝖊 🐐',
  welcomeCardTitle: 'Bienvenue',
  welcomeCardText: 'sur le serveur Discord',
  goodbyeTitle: 'Un membre nous quitte',
  goodbyeBody: '{nom} a quitté le serveur.',
  goodbyeCardTitle: 'Au revoir',
  goodbyeCardText: 'a quitté le serveur',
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
  { key: 'membre', help: 'mention de la personne' },
  { key: 'nom', help: 'son nom Discord' },
];
