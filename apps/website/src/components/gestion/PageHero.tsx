import Image from 'next/image';
import type { ReactNode } from 'react';
import type { Photo } from '@/config/types';
import { cn } from '@/utils/cn';

/**
 * En-tête de page : la photo s'étend derrière le haut de la page, sur toute la largeur du contenu,
 * et se fond dans le noir (dégradés, grain, zoom très lent coupé si « réduire les animations »).
 */
export function PageHero({
  photo,
  title,
  children,
  badge,
}: {
  photo: Photo;
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[340px] overflow-hidden md:h-[400px]"
      >
        <Image
          src={photo.src}
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) calc(100vw - 280px), 100vw"
          className="gestion-kenburns object-cover brightness-[0.7] saturate-[0.85]"
          style={{ objectPosition: photo.focus }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#080808_0%,rgba(8,8,8,0.75)_30%,rgba(8,8,8,0.1)_70%),linear-gradient(0deg,#080808_0%,rgba(8,8,8,0.4)_45%,rgba(8,8,8,0.3)_100%)]" />
        <div className="grain-layer absolute -inset-[10%] opacity-[0.06] mix-blend-overlay" />
      </div>
      <header className={cn('flex flex-col gap-2 pb-6 pt-2 md:pb-10 md:pt-8')}>
        <h1 className="flex flex-wrap items-center gap-x-3 text-balance font-display text-4xl leading-tight md:text-5xl">
          {title}
          {badge}
        </h1>
        {children && (
          <p className="max-w-xl text-pretty text-base text-ivoire/65 md:text-lg">{children}</p>
        )}
      </header>
    </>
  );
}
