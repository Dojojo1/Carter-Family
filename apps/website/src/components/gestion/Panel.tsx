import Image from 'next/image';
import type { ReactNode } from 'react';
import { brand } from '@/config/assets';
import { cn } from '@/utils/cn';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * Écran centré (connexion, mot de passe) : le collage de la famille flouté en fond, comme la page
 * d'entrée du site vitrine, avec vignette, grain et un cadre en verre fumé.
 */
export function AuthPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-noir px-4 py-10 text-ivoire antialiased">
      <Image
        src={`${BASE}/images/carter/intro-collage.webp`}
        alt=""
        fill
        priority
        sizes="100vw"
        className="gestion-kenburns -z-20 scale-110 object-cover blur-[6px] brightness-[0.45] saturate-[0.7]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(8,8,8,0.2)_0%,#080808_85%)]"
      />
      <div
        aria-hidden
        className="grain-layer pointer-events-none absolute -inset-[10%] -z-10 animate-grain opacity-[0.07] mix-blend-overlay"
      />

      <div className="gestion-enter w-full max-w-sm">
        <div className="text-center">
          <p className="font-display text-4xl font-light">
            Carter <span className="italic text-or">family</span>
          </p>
          <p className="eyebrow mt-3 text-[0.65rem] text-ivoire/45">{brand.tagline}</p>
        </div>
        <div className="mt-8 rounded-2xl bg-noir/55 p-6 shadow-[0_0_0_1px_rgba(231,224,210,0.08),0_32px_64px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-8">
          <h1 className="mb-6 text-balance font-display text-3xl">{title}</h1>
          {children}
        </div>
        <p className="mt-6 text-center text-xs text-ivoire/35">
          Espace réservé aux membres de la famille.
        </p>
      </div>
    </main>
  );
}

/** Surface : ombre fine plutôt qu'une bordure, rayon 16 px (contenus internes en 10 px). */
export const surfaceClass =
  'rounded-xl bg-[linear-gradient(180deg,#141210,#0e0d0c)] shadow-[inset_0_0_0_1px_rgba(184,154,86,0.16),0_16px_36px_-18px_rgba(0,0,0,0.8)]';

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
          flush
            ? 'px-3.5 pb-3 pt-3.5 sm:px-[1.125rem] sm:pt-[1.125rem]'
            : 'mb-4 border-b border-ivoire/[0.08] pb-4',
        )}
      >
        <h2 className="font-display text-[1.6rem] leading-tight text-ivoire">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
