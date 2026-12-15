import { describe, expect, it } from 'vitest';
import { dueNotices, type NoticeEvent } from '../src/server/agenda';
import {
  colorNumber,
  discordTime,
  previewTime,
  renderAgendaMessage,
} from '../src/utils/agenda-message';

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

describe('agenda message templates', () => {
  const input = {
    title: 'Réunion',
    description: '',
    startsAt: new Date('2026-12-16T20:00:00Z'),
    repeatWeekly: false,
    creator: 'Antonio',
  };
  const template = { title: '{titre} par {createur}', body: '{date}\n{semaine}\n\n{description}' };

  it('fills the words with Discord timestamps and drops empty lines', () => {
    const message = renderAgendaMessage(template, input, discordTime);
    expect(message.title).toBe('Réunion par Antonio');
    expect(message.description).toBe('<t:1797451200:F>');
  });

  it('keeps unknown words and falls back to the event title when empty', () => {
    const message = renderAgendaMessage({ title: '{rien}', body: '{inconnu}' }, input, discordTime);
    expect(message).toEqual({ title: '{rien}', description: '{inconnu}' });
    expect(
      renderAgendaMessage({ title: '{description}', body: '' }, input, discordTime).title,
    ).toBe('Réunion');
  });

  it('previews dates as Discord shows them', () => {
    const write = previewTime(new Date('2026-12-16T18:00:00Z'));
    expect(write.relative(input.startsAt)).toBe('dans 2 heures');
    expect(write.time(input.startsAt)).toBe('21:00');
  });

  it('reads the bar colour, gold when unreadable', () => {
    expect(colorNumber('#ff0000')).toBe(0xff0000);
    expect(colorNumber('rouge')).toBe(0xd8b46a);
  });
});
