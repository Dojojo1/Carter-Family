import type { ReactNode } from 'react';
import { managementBanners } from '@/config/assets';
import { BannerSlides } from './BannerSlides';
import { Ornament } from './Crest';

/**
 * Bannière de page : les photos de la famille se succèdent en fondu dans un cadre arrondi,
 * le titre posé en bas à gauche sur un dégradé. Chaque page commence par une image différente.
 */
export function PageHero({
  title,
  children,
  badge,
  start = 0,
}: {
  title: ReactNode;
  children?: ReactNode;
  badge?: ReactNode;
  /** Image de départ dans `managementBanners`. */
  start?: number;
}) {
  const photos = [...managementBanners.slice(start), ...managementBanners.slice(0, start)];
  return (
    <header className="relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-2xl p-6 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.9)] sm:p-8 md:min-h-[380px] md:p-10">
      <div aria-hidden className="absolute inset-0 -z-10">
        <BannerSlides photos={photos} />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(8,8,8,0.95)_0%,rgba(8,8,8,0.55)_38%,rgba(8,8,8,0)_72%),linear-gradient(90deg,rgba(8,8,8,0.55)_0%,rgba(8,8,8,0)_55%)]" />
        <div className="grain-layer absolute -inset-[10%] opacity-[0.06] mix-blend-overlay" />
        <div className="absolute inset-0 rounded-2xl shadow-[inset_0_0_0_1px_rgba(184,154,86,0.22)]" />
      </div>
      <h1 className="flex flex-wrap items-center gap-x-3 text-balance font-display text-[2.4rem] leading-tight md:text-[3.25rem]">
        {title}
        {badge}
      </h1>
      {children && (
        <p className="mt-1 max-w-2xl text-pretty font-display text-xl text-ivoire/80 md:text-2xl">
          {children}
        </p>
      )}
      <Ornament className="mt-4 w-32 text-or/70" />
    </header>
  );
}
