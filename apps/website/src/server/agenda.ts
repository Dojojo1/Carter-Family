const WEEK = 7 * 24 * 3600 * 1000;

/** Prochaine date d'un événement : lui-même, ou sa prochaine semaine s'il se répète. */
export function nextOccurrence(
  startsAt: Date,
  repeatWeekly: boolean,
  now = new Date(),
): Date | null {
  if (startsAt >= now) return startsAt;
  if (!repeatWeekly) return null;
  const weeks = Math.ceil((now.getTime() - startsAt.getTime()) / WEEK);
  return new Date(startsAt.getTime() + weeks * WEEK);
}

export const REMINDER_CHOICES = [
  { value: 0, label: 'Pas de rappel' },
  { value: 15, label: '15 min avant' },
  { value: 30, label: '30 min avant' },
  { value: 60, label: '1 h avant' },
  { value: 120, label: '2 h avant' },
  { value: 1440, label: 'La veille' },
] as const;

export interface NoticeEvent {
  id: string;
  scope: 'FAMILY' | 'PERSONAL';
  startsAt: Date;
  repeatWeekly: boolean;
  remindMinutes: number;
  announcedAt: Date | null;
  remindedFor: Date | null;
}

export interface DueNotice {
  id: string;
  kind: 'announce' | 'reminder';
  /** Séance concernée. */
  occurrence: Date;
  /** Le rappel de cette séance est dû : l'annonce le remplace s'il tombe en même temps. */
  remind: boolean;
}

/**
 * Messages à poster maintenant (ADR 0022) : l'annonce d'un événement famille pas encore annoncé, et
 * le rappel d'une séance entrée dans sa fenêtre de rappel et pas encore rappelée.
 */
export function dueNotices(events: Iterable<NoticeEvent>, now = new Date()): DueNotice[] {
  const due: DueNotice[] = [];
  for (const event of events) {
    const occurrence = nextOccurrence(event.startsAt, event.repeatWeekly, now);
    if (!occurrence) continue;
    const announce = event.scope === 'FAMILY' && event.announcedAt === null;
    const remind =
      event.remindMinutes > 0 &&
      occurrence.getTime() - event.remindMinutes * 60_000 <= now.getTime() &&
      event.remindedFor?.getTime() !== occurrence.getTime();
    if (announce || remind)
      due.push({ id: event.id, kind: announce ? 'announce' : 'reminder', occurrence, remind });
  }
  return due;
}
