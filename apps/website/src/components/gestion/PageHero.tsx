import Image from 'next/image';
import type { ReactNode } from 'react';
import type { Photo } from '@/config/types';
import { cn } from '@/utils/cn';
import { Ornament } from './Crest';

/**
 * En-tête de page : la photo s'étend derrière le haut de la page, sur toute la largeur du contenu,
 * et se fond dans le noir (dégradés, grain, zoom très lent coupé si « réduire les animations »).
 */
export function PageHero({
  photo,
  title,
  children,
  badge,
  tall = false,
}: {
  photo: Photo;
  /** Accueil : photo plus haute, le titre descend dans l'image. */
  tall?: boolean;
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <>
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden',
          tall ? 'h-[420px] md:h-[560px]' : 'h-[340px] md:h-[400px]',
        )}
      >
        <Image
          src={photo.src}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) calc(100vw - 280px), 100vw"
          className="gestion-kenburns object-cover brightness-[0.95] saturate-[0.9]"
          style={{ objectPosition: photo.focus }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,8,8,0.92)_0%,rgba(8,8,8,0.55)_32%,rgba(8,8,8,0)_68%),linear-gradient(0deg,#080808_0%,rgba(8,8,8,0.35)_40%,rgba(8,8,8,0.05)_75%)]" />
        <div className="grain-layer absolute -inset-[10%] opacity-[0.06] mix-blend-overlay" />
      </div>
      <header
        className={cn('flex flex-col gap-2 pb-6 md:pb-8', tall ? 'pt-20 md:pt-44' : 'pt-2 md:pt-8')}
      >
        <h1 className="flex flex-wrap items-center gap-x-3 text-balance font-display text-[2.6rem] leading-tight md:text-[3.5rem]">
          {title}
          {badge}
        </h1>
        {children && (
          <p className="max-w-xl text-pretty font-display text-xl text-ivoire/75 md:text-2xl">
            {children}
          </p>
        )}
        <Ornament className="mt-2 w-32 text-or/60" />
      </header>
    </>
  );
}
