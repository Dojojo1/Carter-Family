import type { Database } from '@carter-family/database';
import { excusedMembers } from './absences';
import { weekPay } from './pay';
import { emptyScore, missedQuotas, QUOTAS, scores } from './quotas';

export interface RecapRow {
  id: string;
  name: string;
  /** Sa part des gains déclarés dans la semaine. */
  brought: number;
  /** Rémunération calculée pour la semaine (ADR 0030). */
  due: number;
  /** Montant payé, ou null s'il ne l'est pas encore. */
  paid: number | null;
  /** null : pas de quota pour son grade, ou absent cette semaine ; sinon ce qui manque (vide : quota fait). */
  missed: { label: string; done: number; target: number }[] | null;
}

/**
 * Récapitulatif d'une semaine, membre par membre : ce qu'il a rapporté, ce qui lui est dû et si son
 * quota est fait (un seul quota manqué suffit pour « pas fait »).
 */
export async function weekRecap(
  prisma: Database,
  week: { start: Date; end: Date },
): Promise<RecapRow[]> {
  const [weekScores, excused, due, paid, members] = await Promise.all([
    scores(prisma, week),
    excusedMembers(prisma, week),
    weekPay(prisma, week),
    prisma.memberPay.findMany({
      where: { weekStart: week.start },
      select: { memberId: true, amount: true },
    }),
    prisma.member.findMany({
      select: {
        id: true,
        rpName: true,
        status: true,
        grade: {
          select: { quotaLabs: true, quotaHarvest: true, quotaDrugSales: true, quotaActions: true },
        },
      },
    }),
  ]);
  const paidBy = new Map(paid.map((p) => [p.memberId, p.amount]));
  const rows: RecapRow[] = [];
  for (const m of members) {
    const score = weekScores.get(m.id) ?? emptyScore();
    const grade = m.grade;
    const row: RecapRow = {
      id: m.id,
      name: m.rpName,
      brought: score.gains,
      due: due.get(m.id) ?? 0,
      paid: paidBy.get(m.id) ?? null,
      missed:
        grade && !excused.has(m.id) && QUOTAS.some((q) => grade[q.field] > 0)
          ? missedQuotas(score, grade).map(({ label, done, target }) => ({ label, done, target }))
          : null,
    };
    // les membres partis n'apparaissent que s'ils ont rapporté ou sont à payer
    if (m.status === 'ACTIVE' || row.brought > 0 || row.due > 0 || row.paid !== null)
      rows.push(row);
  }
  return rows.sort((a, b) => b.brought - a.brought || a.name.localeCompare(b.name, 'fr'));
}
