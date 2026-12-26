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

/** Règlement du serveur et son bouton, qui donne le rôle choisi (ADR 0038). */
export const RULES_DEFAULTS = {
  rulesTitle: '📜 Règlement officiel — Discord Family Carter',
  rulesButtonLabel: 'J’accepte le règlement',
  rulesButtonStyle: '3',
  rulesBody:
    'Bienvenue sur le serveur officiel de la Family Carter.\nEn rejoignant ce serveur, vous acceptez l’intégralité du règlement. Le non-respect entraîne des sanctions, sans obligation d’avertissement préalable.\n\n**🧭 Ⅰ — Respect et comportement**\n- Respect obligatoire envers tous les membres.\n- Aucune insulte, harcèlement ou provocation gratuite.\n- Interdiction de propos discriminatoires (racisme, sexisme, homophobie, etc.).\n- Les conflits personnels se règlent en privé.\n- Le staff a toujours le dernier mot.\n\n**💬 Ⅱ — Utilisation des salons**\n- Respectez l’utilité de chaque salon.\n- Pas de spam, de flood ni d’abus d’émojis.\n- Pas de mentions abusives (@everyone / @here).\n- Pas de hors-sujet dans les salons importants.\n- Les annonces officielles ne se commentent pas, sauf autorisation.\n\n**🎙️ Ⅲ — Vocaux**\n- Micro correct obligatoire (pas de bruit constant).\n- Pas de scream ni d’ear rape.\n- Respect des discussions en cours.\n\n**🔐 Ⅳ — Confidentialité**\n- Aucun screen ni partage d’informations internes.\n- Les discussions privées ne sortent pas du serveur.\n- Toute fuite entraîne un bannissement définitif.\n\n**📢 Ⅴ — Publicité et contenu**\n- Aucune publicité sans autorisation du staff.\n- Pas de liens suspects.\n- Contenu NSFW interdit.\n- Pas de contenu illégal.\n\n**⚖️ Ⅵ — Sanctions**\nSelon la gravité : avertissement, mute, kick, ban temporaire ou ban définitif. Les sanctions peuvent être appliquées sans justification publique.\n\n**🖤 Image et réputation**\nLa Family Carter représente une structure organisée et sérieuse. Tout comportement nuisible à l’image du serveur entraîne une exclusion.',
} as const;

/** Texte du règlement : la limite d'un encadré Discord. */
export const RULES_BODY_MAX = 4000;

/** Couleurs de bouton permises par Discord, avec leur numéro. */
export const BUTTON_STYLES = [
  { value: '1', label: 'Bleu' },
  { value: '2', label: 'Gris' },
  { value: '3', label: 'Vert' },
  { value: '4', label: 'Rouge' },
];

export const GREETING_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'nom', help: 'nom affiché de la personne' },
  { key: 'pseudo', help: 'son identifiant Discord (@pseudo)' },
  { key: 'membres', help: 'nombre de membres du serveur, après son arrivée ou son départ' },
  { key: 'serveur', help: 'nom du serveur Discord' },
  { key: 'date', help: 'date du jour (jeudi 26 décembre)' },
];

export interface GreetingValues {
  nom: string;
  pseudo: string;
  membres: string;
  serveur: string;
  date: string;
}

/** Remplace les mots entre accolades ; un mot inconnu reste tel quel. */
export function fillGreeting(text: string, values: GreetingValues): string {
  return text.replace(/\{(\w+)\}/g, (word, key: string) =>
    Object.hasOwn(values, key) ? values[key as keyof GreetingValues] : word,
  );
}
