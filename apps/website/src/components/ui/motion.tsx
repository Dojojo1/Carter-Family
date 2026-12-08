'use client';

import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { Photo, SectionMeta } from '@/config/types';
import { cn } from '@/utils/cn';
import { Picture } from './Picture';

export const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const VIEWPORT = { once: true, margin: '0px 0px -10% 0px' } as const;

/** Apparition progressive : fondu et léger déplacement. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT}
      transition={{ duration: 1.1, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Titre révélé mot à mot depuis un masque.
 * Un mot précédé de "_" est rendu en italique atténué.
 */
export function Heading({
  text,
  as = 'h2',
  className,
  delay = 0,
}: {
  text: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  delay?: number;
}) {
  const Tag = as === 'h1' ? motion.h1 : as === 'h3' ? motion.h3 : motion.h2;
  const lines = text.split('|');
  const plain = lines.map((l) => l.replace(/^[>~]+/, '').replace(/_/g, '')).join(' ');
  return (
    <Tag
      aria-label={plain}
      className={cn('font-display leading-[0.98]', className)}
      initial="hide"
      whileInView="show"
      viewport={VIEWPORT}
      transition={{ staggerChildren: 0.07, delayChildren: delay }}
    >
      {lines.map((raw, li) => {
        const indent = raw.startsWith('>');
        const rest = indent ? raw.slice(1) : raw;
        const italic = rest.startsWith('~');
        const words = (italic ? rest.slice(1) : rest).split(' ');
        return (
          <span key={li} className={cn('block leading-[1.02]', indent && 'pl-[7vw] lg:pl-[12vw]')}>
            {words.map((word, i) => {
              const soft = italic || word.startsWith('_');
              return (
                <span
                  key={i}
                  aria-hidden
                  className="-mb-[0.18em] inline-block overflow-hidden pb-[0.18em] align-bottom"
                >
                  <motion.span
                    className={cn('inline-block', soft && 'italic text-ivoire/60')}
                    variants={{
                      hide: { y: '115%' },
                      show: { y: '0%', transition: { duration: 1.15, ease: EASE } },
                    }}
                  >
                    {(word.startsWith('_') ? word.slice(1) : word) +
                      (i < words.length - 1 ? '\u00A0' : '')}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </Tag>
  );
}

/** Photographie à parallaxe interne : l'image glisse dans son cadre au défilement. */
export function ParallaxPhoto({
  photo,
  amount = 8,
  className,
  imgClassName,
}: {
  photo: Photo;
  amount?: number;
  className?: string;
  imgClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [`-${amount * 0.6}%`, `${amount * 0.6}%`]);
  return (
    <div ref={ref} className={cn('relative overflow-hidden bg-anthracite', className)}>
      <motion.div
        style={{ y, top: `-${amount}%`, bottom: `-${amount}%` }}
        className="absolute inset-x-0 will-change-transform"
      >
        <Picture photo={photo} className={imgClassName} />
      </motion.div>
    </div>
  );
}

/** Photographie dévoilée par un rideau, accompagnée d'un léger dézoom. */
export function RevealPhoto({
  photo,
  className,
  imgClassName,
  from = 'bottom',
}: {
  photo: Photo;
  className?: string;
  imgClassName?: string;
  from?: 'bottom' | 'left' | 'right';
}) {
  const hidden =
    from === 'bottom'
      ? 'inset(100% 0% 0% 0%)'
      : from === 'left'
        ? 'inset(0% 100% 0% 0%)'
        : 'inset(0% 0% 0% 100%)';
  // Le conteneur observé n'est jamais rogné : un élément entièrement masqué par clip-path
  // ne déclenche pas forcément l'observateur d'intersection. Les variantes descendent aux enfants.
  return (
    <motion.div className={className} initial="hide" whileInView="show" viewport={VIEWPORT}>
      <motion.div
        className="h-full w-full overflow-hidden bg-anthracite photo-edge"
        variants={{ hide: { clipPath: hidden }, show: { clipPath: 'inset(0% 0% 0% 0%)' } }}
        transition={{ duration: 1.5, ease: EASE }}
      >
        <motion.div
          className="h-full w-full"
          variants={{ hide: { scale: 1.22 }, show: { scale: 1 } }}
          transition={{ duration: 1.9, ease: EASE }}
        >
          <Picture photo={photo} className={imgClassName} />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/** En-tête de section : numéro, filet qui se dessine, intitulé, titre. */
export function SectionHeader({
  section,
  title,
  children,
  className,
  titleClassName,
  variant = 'left',
  eyebrow = false,
}: {
  section: SectionMeta;
  title: string;
  children?: ReactNode;
  className?: string;
  titleClassName?: string;
  /** Alignement de l'en-tête : chaque section ouvre différemment. */
  variant?: 'left' | 'center' | 'right';
  /** Repère numéroté au-dessus du titre (désactivé par défaut). */
  eyebrow?: boolean;
}) {
  const align =
    variant === 'center'
      ? 'flex flex-col items-center text-center'
      : variant === 'right'
        ? 'flex flex-col items-end text-right'
        : '';
  return (
    <header className={cn(align, className)}>
      {eyebrow && (
        <Reveal y={10}>
          <div className="mb-8 flex items-center gap-5">
            <span className="eyebrow tnum">{section.n}</span>
            <motion.span
              aria-hidden
              className="h-px w-16 origin-left bg-or/60 md:w-28"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.4, ease: EASE }}
            />
            <span className="text-xs uppercase tracking-[0.38em] text-ivoire/60">
              {section.label}
            </span>
          </div>
        </Reveal>
      )}
      <Heading text={title} className={cn('text-[clamp(2.75rem,7.4vw,6.5rem)]', titleClassName)} />
      {children && <div className="mt-8">{children}</div>}
    </header>
  );
}
