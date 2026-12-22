'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { changed } from '@/server/live';
import type { FormState } from '@/app/gestion/form-state';
import { runBackup } from '@/server/backup-run';
import { readBackupConfig } from '@/server/backup-github';
import { field } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';
import { SETTINGS, type SettingKey } from '@/server/settings';

export async function saveSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('settings.manage');
  const values: [SettingKey, string][] = [];
  for (const [key, setting] of Object.entries(SETTINGS) as [
    SettingKey,
    (typeof SETTINGS)[SettingKey],
  ][]) {
    // Chaque onglet a son formulaire : un réglage absent de celui-ci n'est pas touché.
    if (!formData.has(key)) continue;
    const value = field(formData, key).replace(/\r\n/g, '\n').trim();
    if (setting.kind === 'snowflake' && value && !discordSnowflakeSchema.safeParse(value).success)
      return { error: `${setting.label} : identifiant Discord invalide (17 à 20 chiffres).` };
    if (setting.kind === 'text' && value.length > setting.max)
      return { error: `${setting.label} : ${setting.max} caractères au plus.` };
    if (setting.kind === 'hour' && value && !/^(1?\d|2[0-3])$/.test(value))
      return { error: `${setting.label} : heure invalide (0 à 23).` };
    if (setting.kind === 'percent' && value && !/^(100|[1-9]?\d)$/.test(value))
      return { error: `${setting.label} : pourcentage invalide (0 à 100).` };
    if (setting.kind === 'color' && value && !/^#[0-9a-f]{6}$/i.test(value))
      return { error: `${setting.label} : couleur invalide (format #D8B46A).` };
    values.push([key, value || setting.default]);
  }
  const prisma = requireDatabase();
  await prisma.$transaction(
    values.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    ),
  );
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Sauvegarde immédiate vers GitHub (ADR 0021), réservée aux propriétaires. */
export async function backupNow(): Promise<FormState> {
  const account = await requireAccount('settings.manage');
  if (!account.isOwner) return { error: 'Réservé aux propriétaires.' };
  const config = readBackupConfig(process.env);
  if (!config) return { error: 'Sauvegarde non configurée.' };
  const error = await runBackup(requireDatabase(), config);
  changed('/gestion/reglages');
  return error ? { error: `Échec : ${error}.` } : { ok: true };
}
