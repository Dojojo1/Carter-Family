import 'server-only';
import type { AgendaNotice, AgendaNoticesResponse } from '@carter-family/contracts';
import type { DatabaseConnection } from '@carter-family/database';
import { dueNotices } from './agenda';
import { readSettings } from './settings';

type Prisma = DatabaseConnection['prisma'];

/**
 * Remet au bot les annonces et rappels dus, et les marque comme envoyés (ADR 0022). Chaque marque
 * est posée sous condition : deux demandes simultanées ne remettent pas deux fois le même message.
 */
export async function claimAgendaNotices(
  prisma: Prisma,
  now = new Date(),
): Promise<AgendaNoticesResponse> {
  const settings = await readSettings(prisma);
  const channelId = settings.agendaChannelId || settings.announceChannelId || undefined;
  const roleId = settings.familyRoleId || undefined;
  const events = await prisma.event.findMany({
    where: {
      OR: [{ repeatWeekly: true }, { startsAt: { gte: now } }],
      // Famille : seulement si un salon est choisi. Perso : seulement si le créateur a son Discord.
      AND: [
        {
          OR: [
            ...(channelId ? [{ scope: 'FAMILY' as const }] : []),
            { scope: 'PERSONAL', owner: { member: { discordUserId: { not: null } } } },
          ],
        },
      ],
    },
    include: { owner: { select: { member: { select: { discordUserId: true } } } } },
  });
  const byId = new Map(events.map((event) => [event.id, event]));
  const notices: AgendaNotice[] = [];
  for (const due of dueNotices(events, now).slice(0, 100)) {
    const event = byId.get(due.id);
    if (!event) continue;
    const claimed = await prisma.event.updateMany({
      where: {
        id: event.id,
        ...(due.kind === 'announce'
          ? { announcedAt: null }
          : { OR: [{ remindedFor: null }, { remindedFor: { not: due.occurrence } }] }),
      },
      data: {
        ...(due.kind === 'announce' ? { announcedAt: now } : {}),
        ...(due.remind ? { remindedFor: due.occurrence } : {}),
      },
    });
    if (claimed.count === 0) continue;
    const ownerDiscordUserId = event.owner.member?.discordUserId ?? undefined;
    notices.push({
      kind: due.kind,
      scope: event.scope,
      title: event.title,
      description: event.description,
      startsAt: due.occurrence.toISOString(),
      repeatWeekly: event.repeatWeekly,
      ...(ownerDiscordUserId ? { ownerDiscordUserId } : {}),
    });
  }
  return {
    ...(channelId ? { channelId } : {}),
    ...(roleId ? { roleId } : {}),
    notices,
  };
}
