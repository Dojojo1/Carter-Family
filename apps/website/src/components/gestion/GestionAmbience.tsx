'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { CircuitTraces } from './CircuitTraces';

/** Une autre photo que la précédente, au hasard. */
function pick(count: number, previous: number) {
  if (count < 2) return 0;
  const next = Math.floor(Math.random() * (count - 1));
  return next >= previous ? next + 1 : next;
}

/**
 * Décor de la gestion (ADR 0020) : une photo de la banque, tirée au hasard à chaque page et fondue
 * * sur la précédente, montrée en entier (une copie floue remplit les bords) ; et les effets
 * qui suivent la souris (lueur du fond, reflet du métal, bord doré des panneaux `.g-glass`).
 * `photos` arrive déjà mélangé du serveur : la première page montre la première.
 */
export function GestionAmbience({ photos }: { photos: string[] }) {
  const path = usePathname();
  const lastPath = useRef(path);
  // Photos déjà montrées : gardées dans la page, le fondu part toujours d'une image chargée.
  // La précédente reste pleine sous la nouvelle pendant le fondu : pas de creux sombre au milieu.
  const [scene, setScene] = useState({ shown: 0, previous: -1, loaded: [0] });
  // La photo de la page suivante est tirée et décodée d'avance : au changement de page, le fondu
  // part tout de suite au lieu d'attendre le téléchargement (sinon elle surgirait en fin de chargement).
  const upcoming = useRef<{ index: number; ready: Promise<unknown> } | null>(null);
  useEffect(() => {
    const index = pick(photos.length, scene.shown);
    const src = photos[index];
    if (!src) return;
    const image = new Image();
    image.src = src;
    upcoming.current = { index, ready: image.decode().catch(() => undefined) };
  }, [photos, scene.shown]);

  useEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    const next = upcoming.current;
    if (!next) return;
    let cancelled = false;
    void next.ready.then(() => {
      if (cancelled) return;
      setScene(({ shown, loaded }) => ({
        shown: next.index,
        previous: shown,
        loaded: loaded.includes(next.index) ? loaded : [...loaded, next.index],
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [path]);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const root = document.documentElement;
    let frame = 0;
    let last: PointerEvent | null = null;
    const paint = () => {
      frame = 0;
      if (!last) return;
      const { clientX: x, clientY: y } = last;
      root.style.setProperty('--g-mx', `${(x / innerWidth) * 100}%`);
      root.style.setProperty('--g-my', `${(y / innerHeight) * 100}%`);
      root.style.setProperty('--g-sh', `${15 + (x / innerWidth) * 70}%`);
      for (const pane of document.querySelectorAll<HTMLElement>('.g-glass')) {
        const r = pane.getBoundingClientRect();
        pane.style.setProperty('--g-x', `${x - r.left}px`);
        pane.style.setProperty('--g-y', `${y - r.top}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => {
      removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div aria-hidden className="g-scene">
        {scene.loaded.map((i) => {
          const src = photos[i];
          if (!src) return null;
          return (
            <div
              key={src}
              className={cn(
                'g-fam',
                i === scene.shown && 'g-fam-on',
                i === scene.previous && 'g-fam-prev',
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- photos déjà en WebP, servies telles quelles */}
              <img src={src} alt="" decoding="async" className="g-fam-blur" />
              {/* eslint-disable-next-line @next/next/no-img-element -- photos déjà en WebP, servies telles quelles */}
              <img src={src} alt="" decoding="async" className="g-fam-photo" />
            </div>
          );
        })}
      </div>
      <CircuitTraces />
    </>
  );
}
