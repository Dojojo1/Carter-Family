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
