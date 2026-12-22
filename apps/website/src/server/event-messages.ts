import 'server-only';
import type { BotPostedNoticesRequest, DiscordMessage } from '@carter-family/contracts';
import type { Database } from '@carter-family/database';

const EVENT_REF = 'event:';

/** Repère d'un message d'événement : le bot le rend avec le message posté (ADR 0028). */
export const eventRef = (eventId: string) => EVENT_REF + eventId;

/**
 * Retient les messages postés pour des événements. Celui d'un événement supprimé entre-temps est
 * gardé sans événement : il part à l'effacement à la demande suivante.
 */
export async function recordPostedNotices(
  prisma: Database,
  posted: BotPostedNoticesRequest['posted'],
) {
  const forEvents = posted.flatMap(({ ref, channelId, messageId }) =>
    ref.startsWith(EVENT_REF)
      ? [{ eventId: ref.slice(EVENT_REF.length), channelId, messageId }]
      : [],
  );
  if (forEvents.length === 0) return { recorded: 0 };
  const existing = await prisma.event.findMany({
    where: { id: { in: forEvents.map((m) => m.eventId) } },
    select: { id: true },
  });
  const alive = new Set(existing.map((e) => e.id));
  const { count } = await prisma.eventMessage.createMany({
    data: forEvents.map((m) => ({ ...m, eventId: alive.has(m.eventId) ? m.eventId : null })),
    skipDuplicates: true,
  });
  return { recorded: count };
}

/** Messages des événements supprimés, remis une fois au bot pour qu'il les efface. */
export async function claimMessageDeletions(prisma: Database): Promise<DiscordMessage[]> {
  const orphans = await prisma.eventMessage.findMany({
    where: { eventId: null },
    select: { id: true, channelId: true, messageId: true },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });
  if (orphans.length === 0) return [];
  await prisma.eventMessage.deleteMany({ where: { id: { in: orphans.map((m) => m.id) } } });
  return orphans.map(({ channelId, messageId }) => ({ channelId, messageId }));
}
