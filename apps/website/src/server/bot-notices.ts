import 'server-only';
import type { BotNoticesResponse } from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { claimAgendaNotices } from './agenda-notices';
import { claimMessageDeletions } from './event-messages';
import { claimOnce } from './one-shot';
import { claimGreetingTest, claimRecruitPanel, claimRules } from './recruitment';
import { readSettings } from './settings';
import { claimWarningNotices } from './warning-notices';
import { claimWeeklyReport } from './weekly-report';

/**
 * Tout ce que le bot doit poster maintenant, écrit et adressé par le site : annonces et rappels
 * d'agenda (ADR 0022), bilan du dimanche (ADR 0023), avertissements (ADR 0024). Chaque message
 * n'est remis qu'une fois, comme le message du bouton de recrutement (ADR 0035). S'y ajoutent les messages d'événements supprimés, à effacer (ADR 0028).
 */
export async function claimBotNotices(
  prisma: Database,
  now = new Date(),
): Promise<BotNoticesResponse> {
  const settings = await readSettings(prisma);
  const [agenda, report, warnings, panel, rules, greetingTest, deletions, reread] =
    await Promise.all([
      claimAgendaNotices(prisma, settings, now),
      claimWeeklyReport(prisma, settings, now),
      claimWarningNotices(prisma, settings, now),
      claimRecruitPanel(prisma, settings),
      claimRules(prisma, settings),
      claimGreetingTest(prisma, settings),
      claimMessageDeletions(prisma),
      claimOnce(prisma, 'registres'),
    ]);
  // Au plus 100 + 1 + 50 + 1 + 1 + 2 messages : sous la limite du contrat, rien de marqué ne se perd.
  const single = [report, panel, rules].filter((notice) => notice !== null);
  return {
    notices: [...agenda, ...single, ...greetingTest, ...warnings],
    deletions,
    rereadRegistres: reread !== null,
  };
}
