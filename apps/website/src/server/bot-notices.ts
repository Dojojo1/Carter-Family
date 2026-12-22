import 'server-only';
import type { BotNoticesResponse } from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { claimAgendaNotices } from './agenda-notices';
import { claimMessageDeletions } from './event-messages';
import { readSettings } from './settings';
import { claimWarningNotices } from './warning-notices';
import { claimWeeklyReport } from './weekly-report';

/**
 * Tout ce que le bot doit poster maintenant, écrit et adressé par le site : annonces et rappels
 * d'agenda (ADR 0022), bilan du dimanche (ADR 0023), avertissements (ADR 0024). Chaque message
 * n'est remis qu'une fois. S'y ajoutent les messages d'événements supprimés, à effacer (ADR 0028).
 */
export async function claimBotNotices(
  prisma: Database,
  now = new Date(),
): Promise<BotNoticesResponse> {
  const settings = await readSettings(prisma);
  const [agenda, report, warnings, deletions] = await Promise.all([
    claimAgendaNotices(prisma, settings, now),
    claimWeeklyReport(prisma, settings, now),
    claimWarningNotices(prisma, settings, now),
    claimMessageDeletions(prisma),
  ]);
  // Au plus 100 + 1 + 50 messages : sous la limite du contrat, rien de ce qui est marqué ne se perd.
  return { notices: [...agenda, ...(report ? [report] : []), ...warnings], deletions };
}
