/** Semaine de la famille : du lundi 00:00 au dimanche 24:00, heure de Paris. */
const ZONE = 'Europe/Paris';
const DAY = 24 * 3600 * 1000;

/** Décalage de Paris par rapport à UTC à cet instant, en millisecondes (heure d'été comprise). */
function parisOffset(at: Date): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** Instant UTC du lundi 00:00 (Paris) de la semaine qui contient `at`. */
export function weekStart(at: Date = new Date()): Date {
  const local = new Date(at.getTime() + parisOffset(at));
  const monday =
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) -
    ((local.getUTCDay() + 6) % 7) * DAY;
  // Le décalage du lundi peut différer de celui de `at` (changement d'heure dans la semaine).
  const guess = new Date(monday - parisOffset(new Date(monday)));
  return new Date(monday - parisOffset(guess));
}

export function weekRange(at: Date = new Date()) {
  const start = weekStart(at);
  // Lundi suivant : +7 jours, recalé sur minuit Paris (semaine de 167 ou 169 h au changement d'heure).
  const end = weekStart(new Date(start.getTime() + 7 * DAY + 3 * 3600 * 1000));
  return { start, end };
}

export function previousWeek(at: Date = new Date()) {
  return weekRange(new Date(weekStart(at).getTime() - 12 * 3600 * 1000));
}

const dateTime = new Intl.DateTimeFormat('fr-FR', {
  timeZone: ZONE,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});
const dayOnly = new Intl.DateTimeFormat('fr-FR', { timeZone: ZONE, day: 'numeric', month: 'long' });

export const formatDateTime = (at: Date) => dateTime.format(at);
export const formatDay = (at: Date) => dayOnly.format(at);

/** Valeur d'un champ `datetime-local` (heure de Paris) pour cet instant. */
export function toParisInput(at: Date): string {
  return new Date(at.getTime() + parisOffset(at)).toISOString().slice(0, 16);
}

/** Lit un champ `datetime-local` saisi à l'heure de Paris. */
export function fromParisInput(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const asUtc = new Date(`${value}:00Z`);
  if (Number.isNaN(asUtc.getTime())) return null;
  const guess = new Date(asUtc.getTime() - parisOffset(asUtc));
  return new Date(asUtc.getTime() - parisOffset(guess));
}

/** Instant dans `hours` heures (négatif : dans le passé). */
export function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 3600 * 1000);
}
