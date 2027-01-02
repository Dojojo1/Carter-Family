/** Historique d'un membre (ADR 0040) : tout ce qui lui est arrivé, du plus récent au plus ancien. */
export interface TimelineEntry {
  key: string;
  at: Date;
  text: string;
  /** Jour seul (arrivée, absence), sans heure à afficher. */
  dayOnly: boolean;
  tone: 'neutral' | 'bad';
}

interface TimelineSource {
  joinedAt: Date;
  changes: { id: string; kind: 'GRADE' | 'STATUS'; before: string; after: string; at: Date }[];
  warnings: { id: string; reason: string; createdAt: Date }[];
  absences: { id: string; startsOn: Date; endsOn: Date; reason: string }[];
}

const STATUS_TEXT: Record<string, string> = {
  ACTIVE: 'De nouveau actif',
  ABSENT: 'Mis absent',
  LEFT: 'A quitté la famille',
};

export function memberTimeline(
  source: TimelineSource,
  formatDay: (at: Date) => string,
  now = new Date(),
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    {
      key: 'joined',
      at: source.joinedAt,
      text: 'Arrivée dans la famille',
      dayOnly: true,
      tone: 'neutral',
    },
    ...source.changes.map((c) => ({
      key: c.id,
      at: c.at,
      text:
        c.kind === 'GRADE'
          ? `Grade : ${c.before || 'sans grade'} → ${c.after || 'sans grade'}`
          : (STATUS_TEXT[c.after] ?? c.after),
      dayOnly: false,
      tone: 'neutral' as const,
    })),
    ...source.warnings.map((w) => ({
      key: w.id,
      at: w.createdAt,
      text: `Avertissement : ${w.reason}`,
      dayOnly: false,
      tone: 'bad' as const,
    })),
    // une absence à venir n'est pas encore de l'histoire
    ...source.absences
      .filter((a) => a.startsOn <= now)
      .map((a) => ({
        key: a.id,
        at: a.startsOn,
        text: `Absence jusqu’au ${formatDay(a.endsOn)}${a.reason ? ` : ${a.reason}` : ''}`,
        dayOnly: true,
        tone: 'neutral' as const,
      })),
  ];
  return entries.sort((a, b) => b.at.getTime() - a.at.getTime());
}
