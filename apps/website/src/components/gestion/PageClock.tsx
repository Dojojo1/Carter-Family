import type { ReactNode } from 'react';
import { ConsoleClock } from './ConsoleClock';

/**
 * En-tête des onglets : un petit cadre avec la date et l'heure, à droite. Le menu dit déjà où l'on
 * est ; le titre reste pour les lecteurs d'écran. En disposition dock, l'horloge est dans le dock.
 */
export function PageClock({ title }: { title: ReactNode }) {
  return (
    <header className="g-page-clock g-glass g-traced relative self-end rounded-[0.875rem] px-6 py-3">
      <h1 className="sr-only">{title}</h1>
      <ConsoleClock />
    </header>
  );
}
