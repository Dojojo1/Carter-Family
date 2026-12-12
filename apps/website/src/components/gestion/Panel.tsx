import type { ReactNode } from 'react';
import Image from 'next/image';
import { cn } from '@/utils/cn';
import { backdropPhotos } from '@/server/photo-bank';
import { GestionAmbience } from './GestionAmbience';
import { PageClock } from './PageClock';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * Écran centré (connexion, mot de passe) : sur le marbre, une carte de verre avec le blason doré de
 * la famille, le titre et le formulaire (DA de l'ADR 0012).
 */
export async function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  const photos = await backdropPhotos();
  return (
    <main className="gestion-root grid min-h-dvh place-items-center px-5 py-10 antialiased">
      <GestionAmbience photos={photos} />
      <div className="gestion-enter w-full max-w-[25rem]">
        <section className="g-glass g-traced relative rounded-[1.125rem] px-6 pb-7 pt-7 sm:px-8">
          <Image
            src={`${BASE}/images/gestion/logo.webp`}
            alt="Carter Family"
            width={640}
            height={455}
            priority
            className="mx-auto h-auto w-[min(12.5rem,58vw)] drop-shadow-[0_0_1.375rem_rgba(216,180,106,0.25)]"
          />
          <h1 className="mt-7 text-center font-didone text-[2rem] leading-none text-ink">
            {title}
          </h1>
          <span
            aria-hidden
            className="mx-auto mt-4 block h-px w-14 bg-gradient-to-r from-transparent via-or to-transparent"
          />
          <div className="mt-7">{children}</div>
        </section>
        <p className="mt-7 text-center text-[0.68rem] uppercase tracking-[0.24em] text-mute">
          Réservé à la famille
        </p>
      </div>
    </main>
  );
}

/** Bloc encadré discret (formulaires, listes groupées). */
export const surfaceClass = 'border border-line';

/** Cadre de verre d'un bloc de page (avec pistes néon) : celui des sections. */
export const frameClass =
  'g-glass g-traced relative min-w-0 scroll-mt-28 rounded-[0.875rem] px-5 py-6 sm:px-7';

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
  clock = false,
}: {
  id?: string;
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string | undefined;
  /** Sur grand écran, le contenu prend toute la hauteur du bloc (accueil). */
  fill?: boolean;
  /** Premier cadre de l'onglet : la date et l'heure à droite du titre. */
  clock?: boolean;
}) {
  return (
    <section
      id={id}
      className={cn(frameClass, fill && 'xl:flex xl:min-h-0 xl:flex-col', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-white/10 pb-4">
        <h2 className="g-metal font-didone text-[2rem] leading-tight tracking-[-0.01em]">
          {title}
        </h2>
        {(action || clock) && (
          <div className="flex items-baseline gap-6">
            {action && (
              <div className="text-[0.72rem] uppercase tracking-[0.18em] text-mute">{action}</div>
            )}
            {clock && <PageClock />}
          </div>
        )}
      </div>
      <div className={cn('pt-6', fill && 'xl:min-h-0 xl:flex-1')}>{children}</div>
    </section>
  );
}
