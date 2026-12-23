import { describe, expect, it } from 'vitest';
import { canSeeWarehouse, visibleWarehouses } from '../src/server/warehouse-access';

const owner = { isOwner: true, grade: null };
const officer = { isOwner: false, grade: { id: 'officer' } };
const recruit = { isOwner: false, grade: { id: 'recruit' } };
const noGrade = { isOwner: false, grade: null };

describe('hidden safes', () => {
  it('opens a safe without chosen grades to everyone', () => {
    for (const viewer of [owner, officer, recruit, noGrade])
      expect(canSeeWarehouse(viewer, { allowedGradeIds: [] })).toBe(true);
  });

  it('keeps a reserved safe to its grades and the owner', () => {
    const safe = { allowedGradeIds: ['officer'] };
    expect(canSeeWarehouse(owner, safe)).toBe(true);
    expect(canSeeWarehouse(officer, safe)).toBe(true);
    expect(canSeeWarehouse(recruit, safe)).toBe(false);
    expect(canSeeWarehouse(noGrade, safe)).toBe(false);
  });

  it('filters in the database the same way', () => {
    expect(visibleWarehouses(owner)).toEqual({});
    expect(visibleWarehouses(noGrade)).toEqual({ OR: [{ allowedGradeIds: { isEmpty: true } }] });
    expect(visibleWarehouses(recruit)).toEqual({
      OR: [{ allowedGradeIds: { isEmpty: true } }, { allowedGradeIds: { has: 'recruit' } }],
    });
  });
});
