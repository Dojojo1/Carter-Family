import type { DatabaseConnection } from '@carter-family/database';
import { isUniqueViolation } from './database-helpers';
import { formatDay, previousWeek } from './week';

type Prisma = DatabaseConnection['prisma'];

export const QUOTAS = [
  { key: 'labs', field: 'quotaLabs', label: 'Labos' },
  { key: 'harvest', field: 'quotaHarvest', label: 'Points de récolte' },
  { key: 'drugSales', field: 'quotaDrugSales', label: 'Drogue vendue' },
  { key: 'actions', field: 'quotaActions', label: 'Actions' },
] as const;

export type ScoreKey = (typeof QUOTAS)[number]['key'];
export type Score = Record<ScoreKey, number> & { heists: number; gains: number };
type GradeQuotas = Record<(typeof QUOTAS)[number]['field'], number>;

const emptyScore = (): Score => ({
  labs: 0,
  harvest: 0,
  drugSales: 0,
  actions: 0,
  heists: 0,
  gains: 0,
});

/** Scores de chaque membre sur une période, à partir des activités déclarées. */
export async function scores(prisma: Prisma, range: { start: Date; end: Date }) {
  const activities = await prisma.activity.findMany({
    where: { at: { gte: range.start, lt: range.end } },
    select: {
      kind: true,
      amount: true,
      participants: { select: { memberId: true } },
      lines: {
        select: {
          memberId: true,
          quantity: true,
          produced: true,
          item: { select: { category: true } },
        },
      },
    },
  });
  const result = new Map<string, Score>();
  const of = (id: string) => {
    let s = result.get(id);
    if (!s) result.set(id, (s = emptyScore()));
    return s;
  };
  for (const a of activities) {
    const people = a.participants.map((p) => p.memberId);
    for (const id of people) {
      if (a.kind === 'LAB') of(id).labs += 1;
      if (a.kind === 'ACTION') of(id).actions += 1;
      if (a.kind === 'HEIST') of(id).heists += 1;
      // Gain partagé à parts égales entre les participants (hors achats de transac).
      if (a.amount > 0 && a.kind !== 'TRANSACTION')
        of(id).gains += Math.round(a.amount / people.length);
    }
    for (const l of a.lines) {
      if (!l.memberId) continue;
      if (a.kind === 'HARVEST' && l.produced) of(l.memberId).harvest += l.quantity;
      if (a.kind === 'NPC_SALE' && !l.produced && l.item.category === 'DRUGS')
        of(l.memberId).drugSales += l.quantity;
    }
  }
  return result;
}

/** Quotas non atteints (0 = pas de quota pour ce grade). */
export function missedQuotas(score: Score, grade: GradeQuotas | null) {
  if (!grade) return [];
  return QUOTAS.filter((q) => grade[q.field] > 0 && score[q.key] < grade[q.field]).map((q) => ({
    ...q,
    done: score[q.key],
    target: grade[q.field],
  }));
}

/**
 * Clôture la semaine passée une seule fois : un avertissement automatique par membre actif qui
 * n'a pas fait ses quotas. La toute première fois, la semaine passée est seulement marquée
 * (personne n'est averti pour une semaine où la gestion n'était pas encore utilisée).
 */
export async function closePreviousWeek(prisma: Prisma) {
  const week = previousWeek();
  if (await prisma.weekClose.findUnique({ where: { weekStart: week.start } })) return;
  const firstClose = (await prisma.weekClose.count()) === 0;
  try {
    await prisma.weekClose.create({ data: { weekStart: week.start } });
  } catch (error) {
    if (isUniqueViolation(error)) return; // Une autre requête vient de la clôturer.
    throw error;
  }
  if (firstClose) return;

  const [weekScores, members] = await Promise.all([
    scores(prisma, week),
    prisma.member.findMany({
      where: { status: 'ACTIVE', joinedAt: { lt: week.start } },
      select: { id: true, grade: true },
    }),
  ]);
  const warnings = members.flatMap((m) => {
    const missed = missedQuotas(weekScores.get(m.id) ?? emptyScore(), m.grade);
    if (missed.length === 0) return [];
    const detail = missed.map((q) => `${q.label} ${q.done}/${q.target}`).join(', ');
    return [
      {
        memberId: m.id,
        automatic: true,
        reason: `Quota non atteint, semaine du ${formatDay(week.start)} : ${detail}.`,
      },
    ];
  });
  if (warnings.length) await prisma.warning.createMany({ data: warnings });
}
