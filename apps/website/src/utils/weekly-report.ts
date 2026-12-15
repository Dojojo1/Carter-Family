import { fillMessage, type AgendaTemplate, type Placeholder } from './agenda-message';

/**
 * Bilan du dimanche (ADR 0023), posté par le bot dans le salon des annonces. Partagé par le serveur
 * (vrai message) et par l'aperçu de Réglages.
 */

export const REPORT_DEFAULTS = {
  reportTitle: '📊 Bilan de la semaine du {semaine}',
  reportBody: [
    '**Gains : {gains}**',
    '{actions} actions · {braquages} braquages · bénéfice de la compta : {benefice}',
    '',
    '🏆 **Podium**',
    '{podium}',
    '',
    '✅ **Quotas** : {quotas}',
    '',
    '📦 **Stock à refaire** : {stock}',
  ].join('\n'),
  /** Heure de Paris, le dimanche. */
  reportHour: '21',
} as const;

export const REPORT_PLACEHOLDERS: readonly Placeholder[] = [
  { key: 'semaine', help: 'lundi de la semaine (« 14 décembre »)' },
  { key: 'gains', help: 'gains déclarés de la semaine' },
  { key: 'actions', help: 'nombre d’actions' },
  { key: 'braquages', help: 'nombre de braquages' },
  { key: 'benefice', help: 'entrées moins sorties de la compta' },
  { key: 'podium', help: 'les 3 qui ont le plus rapporté' },
  { key: 'quotas', help: 'qui est à jour, qui est en retard' },
  { key: 'stock', help: 'objets sous leur seuil d’alerte' },
];

export interface ReportData {
  weekStart: Date;
  gains: number;
  actions: number;
  heists: number;
  profit: number;
  /** Du plus rapporté au moins ; seuls ceux qui ont rapporté quelque chose. */
  podium: { name: string; gains: number }[];
  quotas: { held: number; late: string[] } | null;
  urgent: { name: string; total: number }[];
}

const MONEY = new Intl.NumberFormat('fr-FR');
const DAY = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  day: 'numeric',
  month: 'long',
});
const MEDALS = ['🥇', '🥈', '🥉'];

export const money = (amount: number) => `${MONEY.format(amount)} $`;

function quotasLine(quotas: ReportData['quotas']) {
  if (!quotas) return 'aucun quota fixé';
  const held = `${quotas.held} à jour`;
  if (quotas.late.length === 0) return `${held}, personne en retard 👏`;
  return `${held}, ${quotas.late.length} en retard (${quotas.late.join(', ')})`;
}

export function renderReport(template: AgendaTemplate, data: ReportData) {
  return fillMessage(
    template,
    {
      semaine: DAY.format(data.weekStart),
      gains: money(data.gains),
      actions: String(data.actions),
      braquages: String(data.heists),
      benefice: money(data.profit),
      podium:
        data.podium
          .slice(0, 3)
          .map((p, i) => `${MEDALS[i]} ${p.name} — ${money(p.gains)}`)
          .join('\n') || 'personne n’a encore rien déclaré',
      quotas: quotasLine(data.quotas),
      stock:
        data.urgent.map((u) => `${u.name} (${MONEY.format(u.total)})`).join(', ') ||
        'rien d’urgent',
    },
    'Bilan de la semaine',
  );
}

/** Données d'exemple de l'aperçu (noms inventés). */
export const SAMPLE_REPORT: ReportData = {
  weekStart: new Date('2026-12-14T00:00:00+01:00'),
  gains: 486_500,
  actions: 23,
  heists: 4,
  profit: 212_000,
  podium: [
    { name: 'Tony Vargas', gains: 154_000 },
    { name: 'Lia Moreno', gains: 121_500 },
    { name: 'Sam Okafor', gains: 98_000 },
  ],
  quotas: { held: 7, late: ['Nico Brandt', 'Eva Lindqvist'] },
  urgent: [
    { name: 'Crack', total: 40 },
    { name: 'Bidon d’essence', total: 12 },
  ],
};
