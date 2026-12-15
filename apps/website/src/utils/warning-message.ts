import {
  fillMessage,
  type AgendaTemplate,
  type Placeholder,
  type TimeWriter,
} from './agenda-message';

/**
 * Message d'avertissement (ADR 0024), posté par le bot dans le salon perso du membre (sinon en
 * privé). Partagé par le serveur (vrai message) et par l'aperçu de Réglages.
 */

export const WARNING_DEFAULTS = {
  warningTitle: '⚠️ Avertissement',
  warningBody: [
    '{membre}, tu as reçu un avertissement.',
    '',
    '**Raison** : {raison}',
    'Donné par {par}, {date}.',
    '',
    'Tu en es à **{total}** avertissement(s).',
  ].join('\n'),
} as const;

export const WARNING_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'membre', help: 'nom RP du membre' },
  { key: 'raison', help: 'raison de l’avertissement' },
  { key: 'par', help: 'qui l’a donné (« la gestion » s’il est automatique)' },
  { key: 'date', help: 'jour et heure' },
  { key: 'total', help: 'nombre d’avertissements du membre' },
];

export interface WarningMessageInput {
  member: string;
  reason: string;
  /** Nom de qui l'a donné ; null : avertissement automatique (quota). */
  by: string | null;
  at: Date;
  total: number;
}

export function renderWarning(
  template: AgendaTemplate,
  input: WarningMessageInput,
  write: TimeWriter,
) {
  return fillMessage(
    template,
    {
      membre: input.member,
      raison: input.reason,
      par: input.by ?? 'la gestion (automatique)',
      date: write.date(input.at),
      total: String(input.total),
    },
    'Avertissement',
  );
}

/** Avertissement d'exemple de l'aperçu (nom inventé). */
export const SAMPLE_WARNING: Omit<WarningMessageInput, 'at' | 'by'> = {
  member: 'Tony Vargas',
  reason: 'Absent au rendez-vous de vendredi sans prévenir.',
  total: 2,
};
