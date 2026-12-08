'use client';

import { motion, type MotionValue } from 'motion/react';
import type { Photo } from '@/config/types';
import { Picture } from './Picture';

/**
 * Fond photographique de l'accueil.
 * Partagé par la section Accueil et par la fin de l'introduction : la traversée
 * se dissout sur une image strictement identique à celle du site, sans raccord.
 */
export function HeroBackdrop({
  photo,
  y,
  scale,
}: {
  photo: Photo;
  /** Parallaxe de défilement (accueil uniquement). */
  y?: MotionValue<string>;
  scale?: MotionValue<number>;
}) {
  return (
    <>
      <motion.div
        className="absolute inset-0 will-change-transform"
        style={{ ...(y ? { y } : {}), ...(scale ? { scale } : {}) }}
      >
        <Picture photo={photo} eager alt="" className="brightness-[0.55] saturate-[0.85]" />
      </motion.div>
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(8,8,8,0.85)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-noir via-noir/60 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-[10%] opacity-[0.07] mix-blend-overlay grain-layer animate-grain"
      />
    </>
  );
}
