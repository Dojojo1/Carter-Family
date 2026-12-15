import { previousWeek, weekRange } from './week';

const HOUR = 3600_000;
/** Bilan manqué (site ou bot arrêté) : rattrapé jusqu'à 12 h après l'heure prévue, pas au-delà. */
const CATCH_UP = 12 * HOUR;

/**
 * Semaine dont le bilan doit partir maintenant (ADR 0023) : son dimanche à `hour` (Paris) est passé
 * depuis moins de 12 h et son bilan n'est pas encore parti (`sentFor` : lundi ISO du dernier envoyé).
 */
export function reportDue(now: Date, hour: number, sentFor: string | null) {
  const safeHour = Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : 21;
  for (const week of [weekRange(now), previousWeek(now)]) {
    // Lundi 00:00 moins (24 - h) heures : le dimanche à h heures (pas de changement d'heure le soir).
    const at = week.end.getTime() - (24 - safeHour) * HOUR;
    const late = now.getTime() - at;
    if (late < 0 || late >= CATCH_UP) continue;
    return sentFor === week.start.toISOString() ? null : week;
  }
  return null;
}
