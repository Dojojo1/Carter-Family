import 'server-only';
import type { BotNotice } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { colorNumber, discordTime } from '@/utils/agenda-message';
import { renderWarning } from '@/utils/warning-message';
import type { SettingKey } from './settings';

type Prisma = DatabaseConnection['prisma'];

/** Un avertissement plus vieux n'est plus envoyé (bot longtemps arrêté) : il serait hors de propos. */
const MAX_AGE = 7 * 24 * 3600_000;

/**
 * Avertissements à envoyer (ADR 0024) : chacun dans le salon perso du membre, qui est mentionné
 * (sinon en privé). Seulement pour un membre relié à son compte Discord ; remis une seule fois.
 */
export async function claimWarningNotices(
  prisma: Prisma,
  settings: Record<SettingKey, string>,
  now = new Date(),
): Promise<BotNotice[]> {
  const warnings = await prisma.warning.findMany({
    where: {
      notifiedAt: null,
      createdAt: { gte: new Date(now.getTime() - MAX_AGE) },
      member: { discordUserId: { not: null } },
    },
    orderBy: { createdAt: 'asc' },
    take: 50,
    select: {
      id: true,
      memberId: true,
      reason: true,
      automatic: true,
      createdAt: true,
      member: { select: { rpName: true, discordUserId: true } },
      createdBy: { select: { username: true, member: { select: { rpName: true } } } },
    },
  });
  if (warnings.length === 0) return [];
  const totals = await prisma.warning.groupBy({
    by: ['memberId'],
    where: { memberId: { in: [...new Set(warnings.map((w) => w.memberId))] } },
    _count: { _all: true },
  });
  const totalOf = new Map(totals.map((t) => [t.memberId, t._count._all]));
  const template = { title: settings.warningTitle, body: settings.warningBody };
  const color = colorNumber(settings.agendaColor);
  const categoryId = settings.personalCategoryId || undefined;

  const notices: BotNotice[] = [];
  for (const w of warnings) {
    const userId = w.member.discordUserId;
    if (!userId) continue;
    const claimed = await prisma.warning.updateMany({
      where: { id: w.id, notifiedAt: null },
      data: { notifiedAt: now },
    });
    if (claimed.count === 0) continue;
    const message = renderWarning(
      template,
      {
        member: w.member.rpName,
        reason: w.reason,
        // Auteur supprimé depuis : on ne dit pas « automatique » d'un avertissement donné à la main.
        by: w.automatic
          ? null
          : (w.createdBy?.member?.rpName ?? w.createdBy?.username ?? 'la direction'),
        at: w.createdAt,
        total: totalOf.get(w.memberId) ?? 1,
      },
      discordTime,
    );
    notices.push({
      to: { type: 'personal', id: userId, ...(categoryId ? { categoryId } : {}) },
      mentionUserId: userId,
      embed: { ...message, color },
    });
  }
  return notices;
}
