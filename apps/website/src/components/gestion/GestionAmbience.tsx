'use client';

import Image from 'next/image';
import { useEffect } from 'react';
import { GestionBoot } from './GestionBoot';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * Décor de la gestion (ADR 0012) : le marbre noir veiné d'or qui respire derrière le verre, le grain, et les
 * effets qui suivent la souris (lueur du fond, reflet du métal, bord doré des panneaux `.g-glass`).
 * Le chargement « piratage » (`GestionBoot`) ne se joue qu'une fois par session.
 */
export function GestionAmbience() {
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
        <Image src={`${BASE}/images/gestion/fond-marbre.webp`} alt="" fill sizes="100vw" />
      </div>
      <div aria-hidden className="g-grain" />
      <GestionBoot />
    </>
  );
}
