import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { ConsoleClock } from './ConsoleClock';
import { OnlinePeople } from './OnlinePeople';

/** Titre des onglets, pour les lecteurs d'écran seulement : le menu dit déjà où l'on est. */
export function PageTitle({ title }: { title: ReactNode }) {
  return <h1 className="sr-only">{title}</h1>;
}

/**
 * Date et heure, rangées à droite de la barre du haut du premier cadre de la page (titre de
 * section, menu, chiffres ou onglets), avec qui est en ligne. En disposition dock, les deux sont
 * dans l'en-tête du dock.
 */
export function PageClock({ className }: { className?: string }) {
  return (
    <div className={cn('g-page-clock flex shrink-0 items-center gap-4', className)}>
      <OnlinePeople />
      <ConsoleClock />
    </div>
  );
}
