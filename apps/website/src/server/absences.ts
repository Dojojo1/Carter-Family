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

/** Membres absents au moins un jour de la semaine : leur quota n'est pas exigé. */
export async function excusedMembers(prisma: Database, week: { start: Date; end: Date }) {
  const absences = await prisma.absence.findMany({
    where: absentDuring(week),
    select: { memberId: true },
  });
  return new Set(absences.map((a) => a.memberId));
}

/**
 * Retour plus tôt que prévu : dernier jour d'absence = hier, ou `null` si l'absence n'a pas
 * commencé avant aujourd'hui (elle n'a alors pas eu lieu).
 */
export function endedEarly(startsOn: Date, now = new Date()): Date | null {
  const yesterday = new Date(dayDate(parisDay(now)).getTime() - 24 * 3600 * 1000);
  return yesterday < startsOn ? null : yesterday;
}
