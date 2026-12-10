import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
import { Wordmark } from './Sidebar';

/** Écran centré (connexion, mot de passe) : nom de la famille, titre Bodoni, formulaire. */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="gestion-root grid min-h-dvh place-items-center px-5 py-12 antialiased">
      <div className="gestion-enter w-full max-w-sm">
        <Wordmark size="lg" />
        <h1 className="mt-14 border-b border-ink pb-5 font-didone text-[2.6rem] leading-none">
          {title}
        </h1>
        <div className="mt-8">{children}</div>
        <p className="mt-10 text-xs uppercase tracking-[0.18em] text-mute">Réservé à la famille.</p>
      </div>
    </main>
  );
}

/** Bloc encadré discret (formulaires, listes groupées). */
export const surfaceClass = 'border border-line';

/**
 * Section : titre Bodoni et lien d'action à droite, filet blanc dessous, contenu sans cadre.
 * `flush` est gardé pour compatibilité : les lignes vont toujours d'un bord à l'autre.
 */
export function Section({
  id,
  title,
  action,
  children,
  className,
  fill = false,
}: {
  id?: string;
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string | undefined;
  /** Sur grand écran, le contenu prend toute la hauteur du bloc (accueil). */
  fill?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(
        'g-glass g-corners relative min-w-0 scroll-mt-28 rounded-[14px] px-5 py-6 sm:px-7',
        fill && 'xl:flex xl:min-h-0 xl:flex-col',
        className,
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-white/10 pb-4">
        <h2 className="g-metal font-didone text-[2rem] leading-tight tracking-[-0.01em]">
          {title}
        </h2>
        {action && (
          <div className="text-[0.72rem] uppercase tracking-[0.18em] text-mute">{action}</div>
        )}
      </div>
      <div className={cn('pt-6', fill && 'xl:min-h-0 xl:flex-1')}>{children}</div>
    </section>
  );
}
