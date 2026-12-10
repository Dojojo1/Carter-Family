import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { ConsoleClock } from './ConsoleClock';

/**
 * En-tête de page : grand titre Bodoni, phrase d'aide, actions. `aside` place un élément
 * (photo, chiffre) à droite sur grand écran.
 */
export function PageHero({
  title,
  children,
  badge,
  action,
  aside,
  compact = false,
}: {
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  aside?: ReactNode;
  /** Version basse (accueil) : tout l'écran tient sans défiler. */
  compact?: boolean;
}) {
  return (
    <header
      className={cn(
        'g-glass g-corners relative grid items-end rounded-[14px] px-5 sm:px-9 xl:grid-cols-[minmax(0,1fr)_auto]',
        compact ? 'gap-6 py-6 sm:py-6 xl:items-center' : 'gap-10 py-8 sm:py-10',
      )}
    >
      <ConsoleClock className="g-hero-clock -mt-3 sm:absolute sm:right-9 sm:top-6 sm:mt-0" />
      <div className="min-w-0">
        <h1
          className={cn(
            'g-metal flex flex-wrap items-baseline gap-x-4 font-didone leading-[0.98] tracking-[-0.02em]',
            compact
              ? 'text-[2.8rem] sm:text-[3.4rem] xl:text-[4rem]'
              : 'text-[3.2rem] sm:text-[4.4rem] xl:text-[5.4rem]',
          )}
        >
          {title}
          {badge}
        </h1>
        {children && (
          <p
            className={cn(
              compact ? 'mt-4' : 'mt-6',
              'max-w-[58ch] text-pretty text-[1.08rem] leading-relaxed text-[#cfcac0]',
            )}
          >
            {children}
          </p>
        )}
        {action && (
          <div className={cn('flex flex-wrap items-center', compact ? 'mt-5 gap-4' : 'mt-8 gap-7')}>
            {action}
          </div>
        )}
      </div>
      {aside}
    </header>
  );
}
