import type { Database } from '@carter-family/database';

/**
 * Demandes faites sur le site et remises une seule fois au bot, à son passage de chaque minute :
 * publier le bouton de recrutement ou le règlement, envoyer un test des messages d'arrivée et de
 * départ, relire les registres des coffres. `value` change à chaque demande.
 */
const ONE_SHOTS = {
  panel: { requested: 'recruitPanelRequestedAt', sent: 'recruitPanelSentAt' },
  greetingTest: { requested: 'greetingTestRequestedAt', sent: 'greetingTestSentAt' },
  rules: { requested: 'rulesRequestedAt', sent: 'rulesSentAt' },
  registres: { requested: 'registresRereadRequestedAt', sent: 'registresRereadSentAt' },
} as const;
export type OneShot = keyof typeof ONE_SHOTS;

export async function requestOnce(prisma: Database, kind: OneShot, value: string) {
  const key = ONE_SHOTS[kind].requested;
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

export async function readOnce(prisma: Database, kind: OneShot) {
  const keys = ONE_SHOTS[kind];
  const rows = await prisma.setting.findMany({
    where: { key: { in: [keys.requested, keys.sent] } },
  });
  const requested = rows.find((r) => r.key === keys.requested)?.value;
  const sent = rows.find((r) => r.key === keys.sent);
  return { requested: requested && sent?.value !== requested ? requested : null, sent };
}

/** La demande en attente, marquée comme remise ; null s'il n'y en a pas ou si une autre l'a prise. */
export async function claimOnce(prisma: Database, kind: OneShot): Promise<string | null> {
  const { requested, sent } = await readOnce(prisma, kind);
  if (!requested) return null;
  const key = ONE_SHOTS[kind].sent;
  // Marqué avant d'être remis : une seconde demande simultanée ne le reposte pas.
  const marked = sent
    ? await prisma.setting.updateMany({
        where: { key, value: sent.value },
        data: { value: requested },
      })
    : await prisma.setting.createMany({
        data: [{ key, value: requested }],
        skipDuplicates: true,
      });
  return marked.count === 1 ? requested : null;
}
