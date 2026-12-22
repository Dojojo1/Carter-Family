'use client';

import { useSyncExternalStore } from 'react';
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

/** Une seule minuterie pour toutes les horloges, qui ne tourne que tant qu'une horloge est affichée. */
function subscribe(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}
/** La seconde en cours : stable entre deux lectures de la même seconde, comme React l'exige. */
const second = () => Math.floor(Date.now() / 1000);
const onServer = () => null;

/**
 * Horloge de la console (ADR 0012) : heure de Paris, à la seconde. Rien avant l'hydratation (le
 * serveur ne connaît pas l'heure du visiteur) ; une horloge recréée plus tard (changement de
 * catégorie) affiche l'heure tout de suite, sans clignoter.
 */
export function ConsoleClock({ className }: { className?: string }) {
  const at = useSyncExternalStore(subscribe, second, onServer);
  const now = at === null ? null : new Date(at * 1000);

  return (
    <div
      className={cn('flex h-8 items-baseline gap-4 font-console text-mute', className)}
      aria-hidden
      data-console-clock
    >
      {now && (
        <>
          <span className="text-[0.68rem] uppercase tracking-[0.18em] max-sm:hidden">
            {DAY.format(now)}
          </span>
          <span className="text-[1.25rem] tracking-[0.06em] text-ink">{TIME.format(now)}</span>
        </>
      )}
    </div>
  );
}
