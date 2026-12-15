import 'server-only';
import type { BotNoticesResponse } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { claimAgendaNotices } from './agenda-notices';
import { readSettings } from './settings';
import { claimWeeklyReport } from './weekly-report';

/**
 * Tout ce que le bot doit poster maintenant, écrit et adressé par le site : annonces et rappels
 * d'agenda (ADR 0022), bilan du dimanche (ADR 0023). Chaque message n'est remis qu'une fois.
 */
export async function claimBotNotices(
  prisma: DatabaseConnection['prisma'],
  now = new Date(),
): Promise<BotNoticesResponse> {
  const settings = await readSettings(prisma);
  const [agenda, report] = await Promise.all([
    claimAgendaNotices(prisma, settings, now),
    claimWeeklyReport(prisma, settings, now),
  ]);
  return { notices: [...agenda, ...(report ? [report] : [])].slice(0, 100) };
}
