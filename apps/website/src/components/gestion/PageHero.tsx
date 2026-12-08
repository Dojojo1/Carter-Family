import type { ReactNode } from 'react';
import type { Photo } from '@/config/types';
import { BannerSlides } from './BannerSlides';
import { Ornament } from './Ornament';

/**
 * En-tête de page : la photo (ou les photos en fondu enchaîné) occupe le haut de la colonne de contenu
 * et se fond dans le noir de la page ; le titre est posé dessus, les cadres suivent sans attendre.
 */
export function PageHero({
  photos,
  title,
  children,
  badge,
}: {
  photos: Photo[];
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[440px] overflow-hidden md:h-[540px] lg:left-[280px]"
      >
        <BannerSlides photos={photos} />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,#080808_0%,rgba(8,8,8,0.82)_22%,rgba(8,8,8,0.25)_55%,rgba(8,8,8,0.35)_100%),linear-gradient(90deg,rgba(8,8,8,0.7)_0%,rgba(8,8,8,0)_45%,rgba(8,8,8,0)_85%,rgba(8,8,8,0.6)_100%)]" />
        <div className="grain-layer absolute -inset-[10%] opacity-[0.06] mix-blend-overlay" />
      </div>
      <header className="flex flex-col pb-2 pt-20 md:pt-40">
        <h1 className="flex flex-wrap items-center gap-x-3 text-balance font-display text-[2.4rem] leading-tight [text-shadow:0_2px_24px_rgba(0,0,0,0.6)] md:text-[3.25rem]">
          {title}
          {badge}
        </h1>
        {children && (
          <p className="mt-1 max-w-2xl text-pretty font-display text-xl text-ivoire/80 [text-shadow:0_1px_12px_rgba(0,0,0,0.7)] md:text-2xl">
            {children}
          </p>
        )}
        <Ornament className="mt-4 w-32 text-or/70" />
      </header>
    </>
  );
}
