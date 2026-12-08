'use client';
/* eslint-disable @next/next/no-img-element -- images déjà en WebP, fondu et repli gérés ici ; next/image casserait l’animation 3D */

import { useCallback, useState } from 'react';
import type { Photo } from '@/config/types';
import { cn } from '@/utils/cn';

type Props = {
  photo: Photo;
  /** Utilise la version allégée de la photo (séquence d'entrée). */
  thumb?: boolean;
  /** Charge immédiatement (au-dessus de la ligne de flottaison). */
  eager?: boolean;
  alt?: string;
  className?: string | undefined;
};

/**
 * Photographie avec fondu d'apparition et repli élégant si l'image est indisponible.
 * Point unique à adapter pour passer à `next/image` (voir DESIGN.md).
 */
export function Picture({ photo, thumb = false, eager = false, alt, className }: Props) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>('loading');
  const src = (thumb && photo.thumb) || photo.src;

  // Une image servie par le HTML (SSR) peut être déjà chargée avant la réaction aux événements.
  const ref = useCallback(
    (el: HTMLImageElement | null) => {
      if (!el || !el.complete) return;
      if (el.naturalWidth > 0) setState('ok');
      else if (eager) setState('error');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- un changement de source doit relancer la vérification
    [src, eager],
  );

  if (state === 'error') {
    return (
      <div
        role="img"
        aria-label={alt ?? photo.alt}
        className={cn('grid h-full w-full place-items-center bg-anthracite', className)}
      >
        <span className="eyebrow text-ivoire/40">Emplacement photo</span>
      </div>
    );
  }

  return (
    <img
      ref={ref}
      src={src}
      alt={alt ?? photo.alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setState('ok')}
      onError={() => setState('error')}
      style={{ objectPosition: photo.focus }}
      className={cn(
        'h-full w-full select-none object-cover transition-opacity duration-1000',
        state === 'ok' ? 'opacity-100' : 'opacity-0',
        className,
      )}
    />
  );
}
