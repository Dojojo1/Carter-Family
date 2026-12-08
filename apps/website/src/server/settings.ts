import type { DatabaseConnection } from '@carter-family/database';

type Prisma = DatabaseConnection['prisma'];

/** Réglages modifiables dans l'onglet Réglages, avec leur valeur par défaut. */
export const SETTINGS = {
  tolerance: { label: 'Tolérance des écarts (objets)', default: '0', kind: 'int' },
  familyRoleId: {
    label: 'Rôle Discord à mentionner (événements famille)',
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
} as const;

export type SettingKey = keyof typeof SETTINGS;

export async function readSettings(prisma: Prisma): Promise<Record<SettingKey, string>> {
  const stored = await prisma.setting.findMany();
  const values = Object.fromEntries(
    Object.entries(SETTINGS).map(([key, s]) => [key, s.default]),
  ) as Record<SettingKey, string>;
  for (const row of stored) if (row.key in SETTINGS) values[row.key as SettingKey] = row.value;
  return values;
}

export async function readTolerance(prisma: Prisma): Promise<number> {
  const row = await prisma.setting.findUnique({ where: { key: 'tolerance' } });
  const value = Number(row?.value ?? 0);
  return Number.isInteger(value) && value >= 0 ? value : 0;
}
