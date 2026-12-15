import 'server-only';
import type { BotNotice } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { isWeaponCategory } from '@/config/management-labels';
import { colorNumber } from '@/utils/agenda-message';
import { renderReport, type ReportData } from '@/utils/weekly-report';
import { summarize } from './accounting';
import { loadTeamWeek } from './dashboard';
import { isUniqueViolation } from './database-helpers';
import { reportDue } from './report-schedule';
import type { SettingKey } from './settings';
import { stockByWarehouse, stockLevel } from './stock';

type Prisma = DatabaseConnection['prisma'];

/** Réglage interne : lundi (ISO) de la dernière semaine dont le bilan est parti. */
const SENT_KEY = 'reportSentFor';

/** Chiffres de la semaine pour le bilan : les mêmes que « La semaine », la compta et le stock. */
export async function loadReportData(
  prisma: Prisma,
  week: { start: Date; end: Date },
): Promise<ReportData> {
  const [team, actions, heists, entries, items, stock] = await Promise.all([
    loadTeamWeek(prisma, week),
    prisma.activity.count({ where: { kind: 'ACTION', at: { gte: week.start, lt: week.end } } }),
    prisma.activity.count({ where: { kind: 'HEIST', at: { gte: week.start, lt: week.end } } }),
    prisma.ledgerEntry.findMany({
      where: { at: { gte: week.start, lt: week.end } },
      select: { kind: true, money: true, amount: true, cleanAmount: true },
    }),
    prisma.item.findMany({ orderBy: { name: 'asc' } }),
    stockByWarehouse(prisma),
  ]);
  const totals = new Map<string, number>();
  for (const byItem of stock.values())
    for (const [itemId, qty] of byItem) totals.set(itemId, (totals.get(itemId) ?? 0) + qty);
  const withQuota = team.filter((m) => m.quota !== null);
  return {
    weekStart: week.start,
    gains: team.reduce((sum, m) => sum + m.gains, 0),
    actions,
    heists,
    profit: summarize(entries).profit,
    podium: team.filter((m) => m.gains > 0).map((m) => ({ name: m.name, gains: m.gains })),
    quotas: withQuota.length
      ? {
          held: withQuota.filter((m) => m.quota === 'held').length,
          late: withQuota.filter((m) => m.quota === 'late').map((m) => m.name),
        }
      : null,
    urgent: items
      .filter((i) => !isWeaponCategory(i.category))
      .map((i) => ({ item: i, total: totals.get(i.id) ?? 0 }))
      .filter(({ item, total }) => stockLevel(total, item) === 'urgent')
      .map(({ item, total }) => ({ name: item.name, total })),
  };
}

/** Marque le bilan de cette semaine comme parti ; faux si une autre demande l'a déjà pris. */
async function claimWeek(prisma: Prisma, weekKey: string): Promise<boolean> {
  const sent = await prisma.setting.findUnique({ where: { key: SENT_KEY } });
  if (sent?.value === weekKey) return false;
  if (sent) {
    const updated = await prisma.setting.updateMany({
      where: { key: SENT_KEY, value: sent.value },
      data: { value: weekKey },
    });
    return updated.count === 1;
  }
  try {
    await prisma.setting.create({ data: { key: SENT_KEY, value: weekKey } });
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}

/** Bilan du dimanche dû maintenant (ADR 0023), remis une seule fois par semaine. */
export async function claimWeeklyReport(
  prisma: Prisma,
  settings: Record<SettingKey, string>,
  now = new Date(),
): Promise<BotNotice | null> {
  if (!settings.announceChannelId) return null;
  const sent = await prisma.setting.findUnique({ where: { key: SENT_KEY } });
  const week = reportDue(now, Number(settings.reportHour), sent?.value ?? null);
  if (!week || !(await claimWeek(prisma, week.start.toISOString()))) return null;
  const message = renderReport(
    { title: settings.reportTitle, body: settings.reportBody },
    await loadReportData(prisma, week),
  );
  return {
    to: { type: 'channel', id: settings.announceChannelId },
    embed: { ...message, color: colorNumber(settings.agendaColor) },
  };
}
