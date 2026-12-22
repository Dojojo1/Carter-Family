import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { ConsoleClock } from './ConsoleClock';

/** Titre des onglets, pour les lecteurs d'écran seulement : le menu dit déjà où l'on est. */
export function PageTitle({ title }: { title: ReactNode }) {
  return <h1 className="sr-only">{title}</h1>;
}

/**
 * Date et heure, rangées à droite de la barre du haut du premier cadre de la page (titre de
 * section, menu, chiffres ou onglets). En disposition dock, l'horloge est dans le dock.
 */
export function PageClock({ className }: { className?: string }) {
  return <ConsoleClock className={cn('g-page-clock shrink-0', className)} />;
}
