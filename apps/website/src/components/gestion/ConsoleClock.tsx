'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/utils/cn';

const TIME = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  timeZone: 'Europe/Paris',
});
const DAY = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Paris',
});

/** Horloge de la console (ADR 0012) : heure de Paris, à la seconde. Rien avant l'hydratation. */
export function ConsoleClock({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  return (
    <div
      className={cn('flex h-8 items-baseline gap-4 font-console text-mute', className)}
      aria-hidden
    >
      {now && (
        <>
          <span className="text-[0.68rem] uppercase tracking-[0.18em]">{DAY.format(now)}</span>
          <span className="text-[1.25rem] tracking-[0.06em] text-ink">{TIME.format(now)}</span>
        </>
      )}
    </div>
  );
}
