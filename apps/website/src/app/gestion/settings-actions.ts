'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import type { FormState } from '@/app/gestion/actions';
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
    const value = field(formData, key).trim();
    if (setting.kind === 'int' && !/^\d{1,7}$/.test(value || '0'))
      return { error: `${setting.label} : nombre entier attendu.` };
    if (setting.kind === 'snowflake' && value && !discordSnowflakeSchema.safeParse(value).success)
      return { error: `${setting.label} : identifiant Discord invalide (17 à 20 chiffres).` };
    values.push([key, value || setting.default]);
  }
  const prisma = requireDatabase();
  await prisma.$transaction(
    values.map(([key, value]) =>
      prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    ),
  );
  revalidatePath('/gestion', 'layout');
  return { ok: true };
}
