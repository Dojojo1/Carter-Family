import type { Database } from '@carter-family/database';
import { AGENDA_BODY_MAX, AGENDA_MESSAGE_DEFAULTS, AGENDA_TITLE_MAX } from '@/utils/agenda-message';
import { RECRUITMENT_DEFAULTS, RULES_BODY_MAX, RULES_DEFAULTS } from '@/utils/recruitment-message';
import { WARNING_DEFAULTS } from '@/utils/warning-message';
import { REPORT_DEFAULTS } from '@/utils/weekly-report';

/** Réglages modifiables dans l'onglet Réglages, avec leur valeur par défaut. */
export const SETTINGS = {
  familyRoleId: {
    label: 'Rôle mentionné (événements famille)',
    default: '',
    kind: 'snowflake',
  },
  agendaChannelId: {
    label: 'Salon de l’agenda',
    default: '',
    kind: 'snowflake',
  },
  alertChannelId: { label: 'Salon des alertes aux chefs', default: '', kind: 'snowflake' },
  announceChannelId: {
    label: 'Salon des annonces (bilan du dimanche)',
    default: '',
    kind: 'snowflake',
  },
  personalCategoryId: { label: 'Catégorie des salons perso', default: '', kind: 'snowflake' },
  memberRoleId: { label: 'Rôle Discord autorisé à se connecter', default: '', kind: 'snowflake' },
  // Messages de l'agenda (ADR 0022) : vides, ils reviennent au format d'origine.
  agendaAnnounceTitle: {
    label: 'Titre de l’annonce',
    default: AGENDA_MESSAGE_DEFAULTS.agendaAnnounceTitle,
    kind: 'text',
    max: AGENDA_TITLE_MAX,
  },
  agendaAnnounceBody: {
    label: 'Texte de l’annonce',
    default: AGENDA_MESSAGE_DEFAULTS.agendaAnnounceBody,
    kind: 'text',
    max: AGENDA_BODY_MAX,
  },
  agendaReminderTitle: {
    label: 'Titre du rappel',
    default: AGENDA_MESSAGE_DEFAULTS.agendaReminderTitle,
    kind: 'text',
    max: AGENDA_TITLE_MAX,
  },
  agendaReminderBody: {
    label: 'Texte du rappel',
    default: AGENDA_MESSAGE_DEFAULTS.agendaReminderBody,
    kind: 'text',
    max: AGENDA_BODY_MAX,
  },
  agendaColor: {
    label: 'Couleur des messages',
    default: AGENDA_MESSAGE_DEFAULTS.agendaColor,
    kind: 'color',
  },
  // Bilan du dimanche (ADR 0023), dans le salon des annonces.
  reportTitle: {
    label: 'Titre du bilan',
    default: REPORT_DEFAULTS.reportTitle,
    kind: 'text',
    max: AGENDA_TITLE_MAX,
  },
  reportBody: {
    label: 'Texte du bilan',
    default: REPORT_DEFAULTS.reportBody,
    kind: 'text',
    max: AGENDA_BODY_MAX,
  },
  reportHour: {
    label: 'Heure du bilan, le dimanche',
    default: REPORT_DEFAULTS.reportHour,
    kind: 'hour',
  },
  // Avertissement (ADR 0024), dans le salon perso du membre.
  warningTitle: {
    label: 'Titre de l’avertissement',
    default: WARNING_DEFAULTS.warningTitle,
    kind: 'text',
    max: AGENDA_TITLE_MAX,
  },
  warningBody: {
    label: 'Texte de l’avertissement',
    default: WARNING_DEFAULTS.warningBody,
    kind: 'text',
    max: AGENDA_BODY_MAX,
  },
  // Rémunération des membres (ADR 0030), en pour cent du bénéfice.
  payDrugSale: { label: 'Vente de drogue', default: '0', kind: 'percent' },
  payTransaction: { label: 'Transac (vente)', default: '0', kind: 'percent' },
  payHeist: { label: 'Braquage', default: '0', kind: 'percent' },
  payAction: { label: 'Action', default: '0', kind: 'percent' },
  // Recrutement et messages d'arrivée et de départ (ADR 0035).
  recruitPanelChannelId: {
    label: 'Salon du bouton de recrutement',
    default: '',
    kind: 'snowflake',
  },
  recruitCategoryId: { label: 'Catégorie des tickets', default: '', kind: 'snowflake' },
  recruitRoleIds: { label: 'Rôles qui voient les tickets', default: '', kind: 'roles' },
  recruitPanelTitle: {
    label: 'Titre du message du bouton',
    default: RECRUITMENT_DEFAULTS.recruitPanelTitle,
    kind: 'text',
    max: AGENDA_TITLE_MAX,
  },
  recruitPanelBody: {
    label: 'Texte du message du bouton',
    default: RECRUITMENT_DEFAULTS.recruitPanelBody,
    kind: 'text',
    max: AGENDA_BODY_MAX,
  },
  recruitButtonLabel: {
    label: 'Texte du bouton',
    default: RECRUITMENT_DEFAULTS.recruitButtonLabel,
    kind: 'text',
    max: 80,
  },
  recruitButtonStyle: {
    label: 'Couleur du bouton',
    default: RECRUITMENT_DEFAULTS.recruitButtonStyle,
    kind: 'buttonStyle',
  },
  welcomeChannelId: { label: 'Salon des arrivées', default: '', kind: 'snowflake' },
  welcomeTitle: {
    label: 'Petite ligne du haut',
    default: RECRUITMENT_DEFAULTS.welcomeTitle,
    kind: 'text',
    max: 60,
  },
  welcomeCardTitle: {
    label: 'Grand titre de la carte',
    default: RECRUITMENT_DEFAULTS.welcomeCardTitle,
    kind: 'text',
    max: 60,
  },
  welcomeCardText: {
    label: 'Ligne sous le titre',
    default: RECRUITMENT_DEFAULTS.welcomeCardText,
    kind: 'text',
    max: 100,
  },
  goodbyeChannelId: { label: 'Salon des départs', default: '', kind: 'snowflake' },
  goodbyeTitle: {
    label: 'Petite ligne du haut',
    default: RECRUITMENT_DEFAULTS.goodbyeTitle,
    kind: 'text',
    max: 60,
  },
  goodbyeCardTitle: {
    label: 'Grand titre de la carte',
    default: RECRUITMENT_DEFAULTS.goodbyeCardTitle,
    kind: 'text',
    max: 60,
  },
  goodbyeCardText: {
    label: 'Ligne sous le titre',
    default: RECRUITMENT_DEFAULTS.goodbyeCardText,
    kind: 'text',
    max: 100,
  },
  greetingCardFooter: {
    label: 'Bas des cartes (en doré)',
    default: RECRUITMENT_DEFAULTS.greetingCardFooter,
    kind: 'text',
    max: 60,
  },
  // Règlement (ADR 0038) : son bouton donne le rôle choisi.
  rulesChannelId: { label: 'Salon du règlement', default: '', kind: 'snowflake' },
  rulesRoleId: { label: 'Rôle donné en acceptant', default: '', kind: 'snowflake' },
  rulesTitle: {
    label: 'Titre du règlement',
    default: RULES_DEFAULTS.rulesTitle,
    kind: 'text',
    max: 256,
  },
  rulesBody: {
    label: 'Texte du règlement',
    default: RULES_DEFAULTS.rulesBody,
    kind: 'text',
    max: RULES_BODY_MAX,
  },
  rulesButtonLabel: {
    label: 'Texte du bouton',
    default: RULES_DEFAULTS.rulesButtonLabel,
    kind: 'text',
    max: 80,
  },
  rulesButtonStyle: {
    label: 'Couleur du bouton',
    default: RULES_DEFAULTS.rulesButtonStyle,
    kind: 'buttonStyle',
  },
} as const;

export type SettingKey = keyof typeof SETTINGS;

export async function readSettings(prisma: Database): Promise<Record<SettingKey, string>> {
  const stored = await prisma.setting.findMany();
  const values = Object.fromEntries(
    Object.entries(SETTINGS).map(([key, s]) => [key, s.default]),
  ) as Record<SettingKey, string>;
  for (const row of stored) if (row.key in SETTINGS) values[row.key as SettingKey] = row.value;
  return values;
}

/** Rôles cochés d'un réglage de type « roles » (identifiants séparés par des virgules). */
export function roleList(value: string): string[] {
  return value.split(',').filter(Boolean);
}
