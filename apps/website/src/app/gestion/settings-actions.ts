'use server';

import { discordSnowflakeSchema } from '@carter-family/contracts';
import { changed } from '@/server/live';
import type { FormState } from '@/app/gestion/form-state';
import { runBackup } from '@/server/backup-run';
import { readBackupConfig } from '@/server/backup-github';
import { field } from '@/server/form-data';
import { requireAccount, requireDatabase } from '@/server/session';
import type { BotNotice } from '@carter-family/contracts';
import { botDoor, postThroughBot } from '@/server/bot-actions';
import {
  greetingTestNotices,
  recruitPanelNotice,
  requestGreetingTest,
  requestRecruitPanel,
  requestRules,
  rulesNotice,
} from '@/server/recruitment';
import { readSettings, SETTINGS, type SettingKey } from '@/server/settings';

export async function saveSettings(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('settings.manage');
  const values: [SettingKey, string][] = [];
  for (const [key, setting] of Object.entries(SETTINGS) as [
    SettingKey,
    (typeof SETTINGS)[SettingKey],
  ][]) {
    // Chaque onglet a son formulaire : un réglage absent de celui-ci n'est pas touché.
    if (!formData.has(key)) continue;
    if (setting.kind === 'roles') {
      // cases à cocher, plus un champ caché vide pour qu'aucune case cochée se remarque
      const roles = [...new Set(formData.getAll(key).map(String).filter(Boolean))];
      if (roles.length > 25 || roles.some((r) => !discordSnowflakeSchema.safeParse(r).success))
        return { error: `${setting.label} : liste de rôles invalide.` };
      values.push([key, roles.join(',')]);
      continue;
    }
    const value = field(formData, key).replace(/\r\n/g, '\n').trim();
    if (setting.kind === 'snowflake' && value && !discordSnowflakeSchema.safeParse(value).success)
      return { error: `${setting.label} : identifiant Discord invalide (17 à 20 chiffres).` };
    // compté en lettres : une lettre spéciale (𝔞, 𝕮) occupe deux unités dans `length`
    if (setting.kind === 'text' && [...value].length > setting.max)
      return { error: `${setting.label} : ${setting.max} caractères au plus.` };
    if (setting.kind === 'hour' && value && !/^(1?\d|2[0-3])$/.test(value))
      return { error: `${setting.label} : heure invalide (0 à 23).` };
    if (setting.kind === 'percent' && value && !/^(100|[1-9]?\d)$/.test(value))
      return { error: `${setting.label} : pourcentage invalide (0 à 100).` };
    if (setting.kind === 'buttonStyle' && value && !/^[1-4]$/.test(value))
      return { error: `${setting.label} : couleur invalide.` };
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

const BOT_OFFLINE = 'Bot injoignable : il le postera à son retour (dans la minute s’il tourne).';

/**
 * Envoie les messages par la porte du bot, tout de suite (ADR 0036). `later` : porte absente, ou
 * bot injoignable avant le premier message ; l'appelant le confie au bot pour son prochain passage
 * et renvoie la réponse rangée dans `later`.
 */
async function postNow(notices: BotNotice[]): Promise<FormState | { later: FormState }> {
  const door = botDoor();
  if (!door) return { later: { ok: true } };
  for (const [index, notice] of notices.entries()) {
    const outcome = await postThroughBot(notice, door);
    if ('offline' in outcome)
      return index === 0
        ? { later: { error: BOT_OFFLINE } }
        : { error: 'Le bot ne répond plus : le reste n’est pas posté.' };
    if ('error' in outcome) return outcome;
  }
  return { ok: true };
}

/** « Publier le bouton » : par la porte du bot tout de suite, sinon à son prochain passage (ADR 0035, 0036). */
export async function publishRecruitPanel(): Promise<FormState> {
  await requireAccount('settings.manage');
  const prisma = requireDatabase();
  const settings = await readSettings(prisma);
  const notice = recruitPanelNotice(settings);
  if (!notice) return { error: 'Règle d’abord le salon du bouton, puis enregistre.' };
  const posted = await postNow([notice]);
  if (!posted || !('later' in posted)) return posted;
  await requestRecruitPanel(prisma);
  changed('/gestion/reglages');
  return posted.later;
}

/** « Publier le règlement » : tout de suite par la porte du bot, sinon à son prochain passage. */
export async function publishRules(): Promise<FormState> {
  await requireAccount('settings.manage');
  const prisma = requireDatabase();
  const settings = await readSettings(prisma);
  const notice = rulesNotice(settings);
  if (!notice) return { error: 'Règle d’abord le salon et le rôle du règlement, puis enregistre.' };
  const posted = await postNow([notice]);
  if (!posted || !('later' in posted)) return posted;
  await requestRules(prisma);
  changed('/gestion/reglages');
  return posted.later;
}

/** « Envoyer un test » : messages d'arrivée et de départ, tout de suite ou au prochain passage du bot. */
export async function sendGreetingTest(): Promise<FormState> {
  const account = await requireAccount('settings.manage');
  const prisma = requireDatabase();
  const settings = await readSettings(prisma);
  if (!settings.welcomeChannelId && !settings.goodbyeChannelId)
    return { error: 'Règle d’abord le salon des arrivées ou des départs, puis enregistre.' };
  const member = account.memberId
    ? await prisma.member.findUnique({
        where: { id: account.memberId },
        select: { rpName: true, discordUserId: true, avatarId: true },
      })
    : null;
  const tester = {
    name: member?.rpName ?? account.username,
    discordUserId: member?.discordUserId ?? null,
    avatarId: member?.avatarId ?? null,
  };
  const posted = await postNow(await greetingTestNotices(prisma, settings, tester));
  if (!posted || !('later' in posted)) return posted;
  await requestGreetingTest(prisma, tester);
  return posted.later;
}
