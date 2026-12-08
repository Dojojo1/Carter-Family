'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import type { Photo } from '@/config/types';
import { cn } from '@/utils/cn';

/** Images de la bannière en fondu enchaîné ; une seule image fixe si « réduire les animations ». */
export function BannerSlides({ photos, interval = 7000 }: { photos: Photo[]; interval?: number }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (photos.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % photos.length), interval);
    return () => window.clearInterval(id);
  }, [photos.length, interval]);

  return (
    <>
      {photos.map((photo, i) => (
        <Image
          key={photo.src}
          src={photo.src}
          alt=""
          fill
          priority={i === 0}
          loading={i === 0 ? undefined : 'eager'}
          sizes="(min-width: 1024px) calc(100vw - 300px), 100vw"
          className={cn(
            'object-cover transition-opacity duration-[1800ms] ease-in-out',
            i === active ? 'gestion-kenburns opacity-100' : 'opacity-0',
          )}
          style={{ objectPosition: photo.focus }}
        />
      ))}
    </>
  );
}
