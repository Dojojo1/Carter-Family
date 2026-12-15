/**
 * Messages d'agenda postés par le bot (ADR 0022), écrits à partir des modèles de Réglages. Partagé
 * par le serveur (vrai message) et par l'aperçu de Réglages : les deux donnent le même texte.
 */

export const AGENDA_MESSAGE_DEFAULTS = {
  agendaAnnounceTitle: '📅 Nouvel événement : {titre}',
  agendaAnnounceBody: '{date} ({dans})\n{semaine}\n\n{description}',
  agendaReminderTitle: '⏰ Rappel : {titre}',
  agendaReminderBody: 'Commence {dans}, à {heure}.\n\n{description}',
  agendaColor: '#D8B46A',
} as const;

/** Mot à insérer dans un modèle, avec ce qu'il devient. */
export interface Placeholder {
  key: string;
  help: string;
}

export const AGENDA_TITLE_MAX = 200;
export const AGENDA_BODY_MAX = 1500;

/** Mots remplacés dans les modèles, avec ce qu'ils deviennent. */
export const AGENDA_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'titre', help: 'titre de l’événement' },
  { key: 'date', help: 'jour et heure en entier' },
  { key: 'heure', help: 'heure seule' },
  { key: 'dans', help: '« dans 2 heures », mis à jour par Discord' },
  { key: 'description', help: 'description de l’événement' },
  { key: 'createur', help: 'qui l’a créé' },
  { key: 'semaine', help: '« Toutes les semaines. » s’il se répète' },
];

export interface AgendaTemplate {
  title: string;
  body: string;
}

export interface AgendaMessageInput {
  title: string;
  description: string;
  startsAt: Date;
  repeatWeekly: boolean;
  creator: string;
}

/** Façon d'écrire une date : horodatage Discord (vrai message) ou texte (aperçu). */
export interface TimeWriter {
  date: (at: Date) => string;
  time: (at: Date) => string;
  relative: (at: Date) => string;
}

const unix = (at: Date) => Math.floor(at.getTime() / 1000);

/** Horodatages Discord : chacun lit la date à son heure, le compte à rebours bouge tout seul. */
export const discordTime: TimeWriter = {
  date: (at) => `<t:${unix(at)}:F>`,
  time: (at) => `<t:${unix(at)}:t>`,
  relative: (at) => `<t:${unix(at)}:R>`,
};

const FULL = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  dateStyle: 'full',
  timeStyle: 'short',
});
const TIME = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', timeStyle: 'short' });
const RELATIVE = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' });

/** Ce que Discord affiche à la place des horodatages, pour l'aperçu. */
export function previewTime(now: Date): TimeWriter {
  return {
    date: (at) => FULL.format(at),
    time: (at) => TIME.format(at),
    relative: (at) => {
      const minutes = Math.round((at.getTime() - now.getTime()) / 60_000);
      if (Math.abs(minutes) < 60) return RELATIVE.format(minutes, 'minute');
      const hours = Math.round(minutes / 60);
      if (Math.abs(hours) < 24) return RELATIVE.format(hours, 'hour');
      return RELATIVE.format(Math.round(hours / 24), 'day');
    },
  };
}

/** Lignes vides en trop retirées : un mot vide (« {description} » sans description) ne laisse pas de trou. */
function tidy(text: string) {
  return text
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Remplit un modèle : chaque `{mot}` connu est remplacé, un mot inconnu reste tel quel. Un titre vide
 * après remplacement est remplacé par `fallbackTitle` (Discord refuserait le message).
 */
export function fillMessage(
  template: AgendaTemplate,
  values: Record<string, string>,
  fallbackTitle: string,
): { title: string; description: string } {
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
  return {
    title: (tidy(fill(template.title)) || fallbackTitle).slice(0, 256),
    description: tidy(fill(template.body)).slice(0, 4000),
  };
}

export function renderAgendaMessage(
  template: AgendaTemplate,
  input: AgendaMessageInput,
  write: TimeWriter,
): { title: string; description: string } {
  return fillMessage(
    template,
    {
      titre: input.title,
      date: write.date(input.startsAt),
      heure: write.time(input.startsAt),
      dans: write.relative(input.startsAt),
      description: input.description,
      createur: input.creator,
      semaine: input.repeatWeekly ? 'Toutes les semaines.' : '',
    },
    input.title,
  );
}

/** Couleur `#RRGGBB` → entier attendu par Discord (or par défaut si illisible). */
export function colorNumber(hex: string): number {
  const match = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  return Number.parseInt(match?.[1] ?? AGENDA_MESSAGE_DEFAULTS.agendaColor.slice(1), 16);
}
