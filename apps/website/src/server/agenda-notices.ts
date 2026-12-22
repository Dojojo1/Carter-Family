import 'server-only';
import type { BotNotice } from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { colorNumber, discordTime, renderAgendaMessage } from '@/utils/agenda-message';
import { dueNotices } from './agenda';
import { eventRef } from './event-messages';
import type { SettingKey } from './settings';

/**
 * Remet au bot les annonces et rappels dus, et les marque comme envoyés (ADR 0022). Chaque marque
 * est posée sous condition : deux demandes simultanées ne remettent pas deux fois le même message.
 */
export async function claimAgendaNotices(
  prisma: Database,
  settings: Record<SettingKey, string>,
  now = new Date(),
): Promise<BotNotice[]> {
  const channelId = settings.agendaChannelId || settings.announceChannelId || undefined;
  const roleId = settings.familyRoleId || undefined;
  const templates = {
    announce: { title: settings.agendaAnnounceTitle, body: settings.agendaAnnounceBody },
    reminder: { title: settings.agendaReminderTitle, body: settings.agendaReminderBody },
  };
  const color = colorNumber(settings.agendaColor);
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
    include: {
      owner: {
        select: { username: true, member: { select: { discordUserId: true, rpName: true } } },
      },
    },
  });
  const byId = new Map(events.map((event) => [event.id, event]));
  const notices: BotNotice[] = [];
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
    const message = renderAgendaMessage(
      templates[due.kind],
      {
        title: event.title,
        description: event.description,
        startsAt: due.occurrence,
        repeatWeekly: event.repeatWeekly,
        creator: event.owner.member?.rpName ?? event.owner.username,
      },
      discordTime,
    );
    const to =
      event.scope === 'FAMILY'
        ? channelId && { type: 'channel' as const, id: channelId }
        : ownerDiscordUserId && { type: 'user' as const, id: ownerDiscordUserId };
    if (!to) continue;
    notices.push({
      ref: eventRef(event.id),
      to,
      // Seuls les messages famille mentionnent le rôle ; un rappel perso part en privé, sans mention.
      ...(event.scope === 'FAMILY' && roleId ? { mentionRoleId: roleId } : {}),
      embed: { ...message, color },
    });
  }
  return notices;
}
