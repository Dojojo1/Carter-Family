import { describe, expect, it } from 'vitest';
import { dueNotices, type NoticeEvent } from '../src/server/agenda';

const NOW = new Date('2026-12-15T18:00:00Z');
const at = (iso: string) => new Date(iso);
const event = (over: Partial<NoticeEvent> = {}): NoticeEvent => ({
  id: 'e1',
  scope: 'FAMILY',
  startsAt: at('2026-12-16T20:00:00Z'),
  repeatWeekly: false,
  remindMinutes: 60,
  announcedAt: null,
  remindedFor: null,
  ...over,
});

describe('agenda notices for the bot', () => {
  it('announces a new family event once', () => {
    expect(dueNotices([event()], NOW)).toMatchObject([{ kind: 'announce', remind: false }]);
    expect(dueNotices([event({ announcedAt: NOW })], NOW)).toEqual([]);
  });

  it('never announces a personal event', () => {
    expect(dueNotices([event({ scope: 'PERSONAL' })], NOW)).toEqual([]);
  });

  it('reminds when the reminder window opens, once', () => {
    const soon = event({ announcedAt: NOW, startsAt: at('2026-12-15T18:45:00Z') });
    expect(dueNotices([soon], NOW)).toMatchObject([{ kind: 'reminder', remind: true }]);
    expect(dueNotices([{ ...soon, remindedFor: soon.startsAt }], NOW)).toEqual([]);
    expect(dueNotices([{ ...soon, remindMinutes: 30 }], NOW)).toEqual([]);
    expect(dueNotices([{ ...soon, remindMinutes: 0 }], NOW)).toEqual([]);
  });

  it('an announcement inside the window also counts as the reminder', () => {
    const due = dueNotices([event({ startsAt: at('2026-12-15T18:30:00Z') })], NOW);
    expect(due).toMatchObject([{ kind: 'announce', remind: true }]);
  });

  it('reminds a weekly event again the next week', () => {
    const weekly = event({
      announcedAt: NOW,
      repeatWeekly: true,
      startsAt: at('2026-12-08T18:30:00Z'),
      remindedFor: at('2026-12-08T18:30:00Z'),
    });
    const [due] = dueNotices([weekly], NOW);
    expect(due?.occurrence.toISOString()).toBe('2026-12-15T18:30:00.000Z');
  });

  it('skips past one-off events', () => {
    expect(dueNotices([event({ startsAt: at('2026-12-15T17:00:00Z') })], NOW)).toEqual([]);
  });
});
