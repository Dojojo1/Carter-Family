import type { MemberStatus, Transaction } from '@carter-family/database';

type State = { gradeId: string | null; status: MemberStatus };

/** Garde la trace d'un changement de grade ou de statut (ADR 0040) ; rien si rien n'a changé. */
export async function recordMemberChange(
  tx: Transaction,
  memberId: string,
  before: State,
  after: State,
) {
  if (before.gradeId !== after.gradeId) {
    const ids = [before.gradeId, after.gradeId].filter((id) => id !== null);
    const grades = await tx.grade.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    const name = (id: string | null) => grades.find((g) => g.id === id)?.name ?? '';
    await tx.memberChange.create({
      data: { memberId, kind: 'GRADE', before: name(before.gradeId), after: name(after.gradeId) },
    });
  }
  if (before.status !== after.status)
    await tx.memberChange.create({
      data: { memberId, kind: 'STATUS', before: before.status, after: after.status },
    });
}
