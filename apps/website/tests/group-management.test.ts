import { describe, expect, it, vi } from 'vitest';
import {
  absentDuring,
  dayDate,
  endedEarly,
  excusedMembers,
  parisDay,
} from '../src/server/absences';
import { recordMemberChange } from '../src/server/member-history';
import { can } from '../src/server/permissions';
import { closePreviousWeek } from '../src/server/quotas';
import { weekRange } from '../src/server/week';
import { memberTimeline } from '../src/utils/member-timeline';

describe('absences', () => {
  it('uses Paris days', () => {
    expect(parisDay(new Date('2027-01-02T23:30:00Z'))).toBe('2027-01-03');
  });

  it('covers the whole week, Monday to Sunday', () => {
    const where = absentDuring(weekRange(new Date('2027-01-06T12:00:00Z')));
    expect(where.endsOn.gte).toEqual(dayDate('2027-01-04'));
    expect(where.startsOn.lte).toEqual(dayDate('2027-01-10'));
  });

  it('ends yesterday when back early, or never happened', () => {
    const now = new Date('2027-01-06T12:00:00Z');
    expect(endedEarly(dayDate('2027-01-04'), now)).toEqual(dayDate('2027-01-05'));
    expect(endedEarly(dayDate('2027-01-06'), now)).toBeNull();
  });

  it('excuses from three days within the week', async () => {
    const absence = (memberId: string, startsOn: string, endsOn: string) => ({
      memberId,
      startsOn: dayDate(startsOn),
      endsOn: dayDate(endsOn),
    });
    const prisma = {
      absence: {
        findMany: async () => [
          absence('two', '2027-01-05', '2027-01-06'),
          absence('three', '2027-01-08', '2027-01-10'),
          // longue, mais deux jours seulement dans cette semaine
          absence('before', '2026-12-20', '2027-01-05'),
          absence('split', '2027-01-04', '2027-01-05'),
          absence('split', '2027-01-09', '2027-01-20'),
        ],
      },
    } as unknown as Parameters<typeof excusedMembers>[0];
    const week = weekRange(new Date('2027-01-06T12:00:00Z'));
    expect([...(await excusedMembers(prisma, week))]).toEqual(['three', 'split']);
  });

  it('gives no quota warning to an absent member', async () => {
    const grade = { quotaLabs: 1, quotaHarvest: 0, quotaDrugSales: 0, quotaActions: 0 };
    const createMany = vi.fn();
    const prisma = {
      weekClose: { findUnique: async () => null, count: async () => 3, create: async () => ({}) },
      activity: { findMany: async () => [] },
      absence: {
        findMany: async () => [
          { memberId: 'away', startsOn: dayDate('2000-01-01'), endsOn: dayDate('2100-01-01') },
        ],
      },
      member: {
        findMany: async () => [
          { id: 'away', grade },
          { id: 'here', grade },
        ],
      },
      warning: { createMany },
    } as unknown as Parameters<typeof closePreviousWeek>[0];
    await closePreviousWeek(prisma);
    const { data } = createMany.mock.calls[0]![0] as { data: { memberId: string }[] };
    expect(data.map((w) => w.memberId)).toEqual(['here']);
  });
});

describe('member history', () => {
  it('records only what changed, with the grade names', async () => {
    const create = vi.fn();
    const tx = {
      grade: { findMany: async () => [{ id: 'b', name: 'Soldat' }] },
      memberChange: { create },
    } as unknown as Parameters<typeof recordMemberChange>[0];
    const before = { gradeId: null, status: 'ACTIVE' } as const;
    await recordMemberChange(tx, 'm', before, before);
    expect(create).not.toHaveBeenCalled();
    await recordMemberChange(tx, 'm', before, { gradeId: 'b', status: 'ACTIVE' });
    expect(create.mock.calls).toEqual([
      [{ data: { memberId: 'm', kind: 'GRADE', before: '', after: 'Soldat' } }],
    ]);
  });

  it('lists everything, newest first, without future absences', () => {
    const at = (day: string) => dayDate(day);
    const timeline = memberTimeline(
      {
        joinedAt: at('2026-11-01'),
        changes: [
          { id: 'c', kind: 'GRADE', before: '', after: 'Soldat', at: at('2026-12-01') },
          { id: 's', kind: 'STATUS', before: 'ACTIVE', after: 'LEFT', at: at('2027-01-01') },
        ],
        warnings: [{ id: 'w', reason: 'Retard', createdAt: at('2026-12-10') }],
        absences: [
          { id: 'a', startsOn: at('2026-12-05'), endsOn: at('2026-12-06'), reason: '' },
          { id: 'z', startsOn: at('2027-02-01'), endsOn: at('2027-02-02'), reason: '' },
        ],
      },
      () => 'JOUR',
      at('2027-01-02'),
    );
    expect(timeline.map((t) => t.text)).toEqual([
      'A quitté la famille',
      'Avertissement : Retard',
      'Absence jusqu’au JOUR',
      'Grade : sans grade → Soldat',
      'Arrivée dans la famille',
    ]);
  });
});

describe('private notes', () => {
  it('stay closed until the grade gets the permission', () => {
    const viewer = (permissions: string[]) => ({ isOwner: false, grade: { permissions } });
    expect(can(viewer(['members.edit', 'personal.viewAll']), 'notes.private')).toBe(false);
    expect(can(viewer(['notes.private']), 'notes.private')).toBe(true);
  });
});
