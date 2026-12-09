import type { ReactNode } from 'react';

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
}: {
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <header className="grid items-end gap-10 xl:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <h1 className="flex flex-wrap items-baseline gap-x-4 font-didone text-[3.2rem] leading-[0.98] tracking-[-0.02em] sm:text-[4.4rem] xl:text-[5.4rem]">
          {title}
          {badge}
        </h1>
        {children && (
          <p className="mt-6 max-w-[58ch] text-pretty text-[1.08rem] leading-relaxed text-[#cfcac0]">
            {children}
          </p>
        )}
        {action && <div className="mt-8 flex flex-wrap items-center gap-7">{action}</div>}
      </div>
      {aside}
    </header>
  );
}
