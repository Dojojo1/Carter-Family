import type { Database } from '@carter-family/database';
import { toParisInput } from './week';

// Absences déclarées (ADR 0040) : des jours entiers, heure de Paris, rangés à minuit UTC en base.

/** Jour de Paris (« 2027-01-02 ») de cet instant. */
export const parisDay = (at: Date = new Date()) => toParisInput(at).slice(0, 10);
export const dayDate = (day: string) => new Date(`${day}T00:00:00Z`);

/** Absences qui touchent au moins un jour de la période (`end` non compris). */
export function absentDuring(range: { start: Date; end: Date }) {
  return {
    startsOn: { lte: dayDate(parisDay(new Date(range.end.getTime() - 1))) },
    endsOn: { gte: dayDate(parisDay(range.start)) },
  };
}

const DAY = 24 * 3600 * 1000;
/** Jours d'absence dans la semaine à partir desquels le quota n'est pas exigé. */
export const EXCUSED_DAYS = 3;

/** Membres absents au moins trois jours de la semaine, en une ou plusieurs absences. */
export async function excusedMembers(prisma: Database, week: { start: Date; end: Date }) {
  const where = absentDuring(week);
  const absences = await prisma.absence.findMany({
    where,
    select: { memberId: true, startsOn: true, endsOn: true },
  });
  const days = new Map<string, number>();
  for (const { memberId, startsOn, endsOn } of absences) {
    // seulement la part de l'absence qui tombe dans la semaine
    const first = Math.max(startsOn.getTime(), where.endsOn.gte.getTime());
    const last = Math.min(endsOn.getTime(), where.startsOn.lte.getTime());
    days.set(memberId, (days.get(memberId) ?? 0) + Math.round((last - first) / DAY) + 1);
  }
  return new Set([...days].filter(([, count]) => count >= EXCUSED_DAYS).map(([id]) => id));
}

/**
 * Retour plus tôt que prévu : dernier jour d'absence = hier, ou `null` si l'absence n'a pas
 * commencé avant aujourd'hui (elle n'a alors pas eu lieu).
 */
export function endedEarly(startsOn: Date, now = new Date()): Date | null {
  const yesterday = new Date(dayDate(parisDay(now)).getTime() - DAY);
  return yesterday < startsOn ? null : yesterday;
}
