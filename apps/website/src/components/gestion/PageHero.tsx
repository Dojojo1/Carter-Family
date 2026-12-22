import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { TraceSlot } from './CircuitTraces';
import { ConsoleClock } from './ConsoleClock';
import { OnlinePeople } from './OnlinePeople';

/**
 * En-tête de page : phrase d'aide, actions et horloge. Le grand titre Bodoni n'est affiché que sur
 * l'accueil (`compact`) ou avec `showTitle` (la fiche d'un autre membre) : ailleurs le menu dit déjà
 * où l'on est, le titre reste pour les lecteurs d'écran. `aside` place un élément (photo, chiffre) à
 * droite sur grand écran.
 */
export function PageHero({
  title,
  children,
  badge,
  action,
  aside,
  compact = false,
  showTitle = compact,
}: {
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  aside?: ReactNode;
  /** Version basse (accueil) : tout l'écran tient sans défiler. */
  compact?: boolean;
  /** Afficher le grand titre (par défaut seulement sur l'accueil). */
  showTitle?: boolean;
}) {
  return (
    <header
      className={cn(
        'g-glass g-traced relative grid items-end rounded-[0.875rem] px-5 sm:px-9 xl:grid-cols-[minmax(0,1fr)_auto]',
        compact ? 'gap-6 py-6 sm:py-6 xl:items-center' : 'gap-6 py-6 sm:py-7',
      )}
    >
      <div className="g-hero-clock -mt-3 flex items-center gap-4 sm:absolute sm:right-9 sm:top-6 sm:mt-0">
        <OnlinePeople />
        <ConsoleClock />
      </div>
      <div className="min-w-0">
        <h1
          className={cn(
            'g-metal flex flex-wrap items-baseline gap-x-4 font-didone leading-[0.98] tracking-[-0.02em]',
            !showTitle && 'sr-only',
            compact
              ? 'text-[2.8rem] sm:text-[3.4rem] xl:text-[4rem]'
              : 'text-[3.2rem] sm:text-[4.4rem] xl:text-[5.4rem]',
          )}
        >
          {title}
          {badge}
        </h1>
        {children && (
          <div
            className={cn(
              compact && 'mt-4',
              !compact && showTitle && 'mt-6',
              !compact && 'sm:pr-56 xl:pr-0',
              'max-w-[58ch] text-pretty text-[1.08rem] leading-relaxed text-[#cfcac0]',
            )}
          >
            {children}
          </div>
        )}
        {action && (
          <div
            className={cn(
              'flex flex-wrap items-center',
              compact ? 'mt-5 gap-4' : 'gap-7',
              !compact && (children || showTitle) && 'mt-6',
            )}
          >
            {action}
          </div>
        )}
      </div>
      {aside}
      <TraceSlot />
    </header>
  );
}
