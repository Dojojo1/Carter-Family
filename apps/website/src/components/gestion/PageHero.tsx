import Image from 'next/image';
import type { ReactNode } from 'react';
import type { Photo } from '@/config/types';
import { cn } from '@/utils/cn';

/**
 * Bandeau d'en-tête façon site vitrine : photo de la famille, dégradé vers le noir,
 * grain de film et zoom très lent (coupé si « réduire les animations »).
 */
export function PageHero({
  photo,
  eyebrow,
  title,
  children,
  size = 'md',
}: {
  photo: Photo;
  eyebrow: string;
  title: string;
  children?: ReactNode;
  size?: 'md' | 'lg';
}) {
  return (
    <header
      className={cn(
        'relative isolate flex overflow-hidden rounded-2xl bg-anthracite shadow-[0_0_0_1px_rgba(231,224,210,0.06),0_24px_48px_-24px_rgba(0,0,0,0.8)]',
        size === 'lg' ? 'min-h-[22rem] md:min-h-[26rem]' : 'min-h-56 md:min-h-64',
      )}
    >
      <Image
        src={photo.src}
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 1000px, 100vw"
        className="gestion-kenburns -z-20 object-cover brightness-[0.75] saturate-[0.85] contrast-[1.05]"
        style={{ objectPosition: photo.focus }}
      />
      {/* Dégradés : lisibilité du texte à gauche et en bas, fondu dans la page */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#080808_0%,rgba(8,8,8,0.82)_35%,rgba(8,8,8,0.15)_75%),linear-gradient(0deg,#080808_0%,transparent_55%)]"
      />
      <div
        aria-hidden
        className="grain-layer pointer-events-none absolute -inset-[10%] -z-10 opacity-[0.06] mix-blend-overlay"
      />
      <div className="mt-auto flex max-w-xl flex-col gap-3 p-6 sm:p-8 md:p-10">
        <p className="eyebrow text-or">{eyebrow}</p>
        <h1
          className={cn(
            'text-balance font-display font-light leading-[0.95]',
            size === 'lg' ? 'text-5xl md:text-7xl' : 'text-4xl md:text-6xl',
          )}
        >
          {title}
        </h1>
        {children && (
          <div className="text-pretty text-sm text-ivoire/65 md:text-base">{children}</div>
        )}
      </div>
    </header>
  );
}
