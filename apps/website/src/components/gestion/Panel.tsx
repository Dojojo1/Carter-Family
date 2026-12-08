import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** Écran centré (connexion, changement de mot de passe), avec le halo or du site vitrine. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-noir px-4 text-ivoire antialiased">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-20%] size-[70vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(184,154,86,0.12),transparent)]"
      />
      <div className="gestion-enter relative w-full max-w-sm">
        <p className="text-center font-display text-2xl">
          Carter <span className="italic text-or">family</span>
        </p>
        <div className={cn(surfaceClass, 'mt-8 p-6 sm:p-8')}>
          <h1 className="mb-6 text-balance font-display text-3xl">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

/** Surface : ombre fine plutôt qu'une bordure, rayon 16 px (contenus internes en 10 px). */
export const surfaceClass =
  'rounded-2xl bg-anthracite/60 shadow-[0_0_0_1px_rgba(231,224,210,0.06),0_8px_24px_-12px_rgba(0,0,0,0.6)]';

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-2">
      <p className="eyebrow text-or">{eyebrow}</p>
      <h1 className="text-balance font-display text-4xl md:text-5xl">{title}</h1>
      {children && <p className="max-w-xl text-pretty text-sm text-ivoire/55">{children}</p>}
    </header>
  );
}

export function Section({
  title,
  action,
  children,
  flush = false,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  /** Liste pleine largeur : 6 px de marge, lignes en 10 px (16 = 10 + 6, rayons concentriques). */
  flush?: boolean;
}) {
  return (
    <section className={cn(surfaceClass, flush ? 'p-1.5' : 'p-5 sm:p-6')}>
      <div
        className={cn(
          'flex items-center justify-between gap-4',
          flush ? 'px-3.5 pb-3 pt-3.5 sm:px-[1.125rem] sm:pt-[1.125rem]' : 'mb-5',
        )}
      >
        <h2 className="text-xs uppercase tracking-[0.22em] text-ivoire/50">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
