import { describe, expect, it } from 'vitest';
import { fromParisInput, toParisInput, weekRange, weekStart } from '../src/server/week';

describe('family week (Paris time)', () => {
  it('starts on Monday midnight in Paris, winter and summer', () => {
    // Mercredi 9 déc. 2026 15:00 UTC → lundi 7 déc. 00:00 Paris = 6 déc. 23:00 UTC.
    expect(weekStart(new Date('2026-12-09T15:00:00Z')).toISOString()).toBe(
      '2026-12-06T23:00:00.000Z',
    );
    // Été : lundi 6 juil. 2026 00:00 Paris = 5 juil. 22:00 UTC.
    expect(weekStart(new Date('2026-07-12T21:59:00Z')).toISOString()).toBe(
      '2026-07-05T22:00:00.000Z',
    );
  });

  it('switches at Sunday midnight Paris, not UTC', () => {
    // Dimanche 13 déc. 23:30 Paris = 22:30 UTC : encore la semaine du 7.
    expect(weekStart(new Date('2026-12-13T22:30:00Z')).toISOString()).toBe(
      '2026-12-06T23:00:00.000Z',
    );
    // Lundi 14 déc. 00:30 Paris = 13 déc. 23:30 UTC : nouvelle semaine.
    expect(weekStart(new Date('2026-12-13T23:30:00Z')).toISOString()).toBe(
      '2026-12-13T23:00:00.000Z',
    );
  });

  it('handles the daylight-saving week (end of March)', () => {
    const { start, end } = weekRange(new Date('2026-03-25T12:00:00Z'));
    expect(start.toISOString()).toBe('2026-03-22T23:00:00.000Z');
    expect(end.toISOString()).toBe('2026-03-29T22:00:00.000Z');
  });

  it('round-trips a Paris datetime-local value', () => {
    const at = fromParisInput('2026-12-08T21:30');
    expect(at?.toISOString()).toBe('2026-12-08T20:30:00.000Z');
    expect(toParisInput(at!)).toBe('2026-12-08T21:30');
    expect(fromParisInput('nope')).toBeNull();
  });
});

describe('agenda', () => {
  it('moves a weekly event to its next week once passed', async () => {
    const { nextOccurrence } = await import('../src/server/agenda');
    const now = new Date('2026-12-08T20:00:00Z');
    const past = new Date('2026-12-01T19:00:00Z');
    expect(nextOccurrence(past, false, now)).toBeNull();
    expect(nextOccurrence(past, true, now)?.toISOString()).toBe(
      '2026-12-08T19:00:00.000Z'.replace('08T19', '15T19'),
    );
    const future = new Date('2026-12-09T19:00:00Z');
    expect(nextOccurrence(future, false, now)).toBe(future);
  });
});
