'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import type { ArchiveFilter, ArchiveItem, SectionMeta } from '@/config/types';
import { Picture } from '@/components/ui/Picture';
import { EASE, Reveal, SectionHeader } from '@/components/ui/motion';
import { cn } from '@/utils/cn';

const LAYOUT: Record<NonNullable<ArchiveItem['layout']>, string> = {
  wide: 'col-span-2',
  tall: 'row-span-2',
  large: 'col-span-2 row-span-2',
};

export function Archives({
  section,
  filters,
  items,
}: {
  section: SectionMeta;
  filters: ArchiveFilter[];
  items: ArchiveItem[];
}) {
  const [filter, setFilter] = useState<ArchiveFilter>(filters[0] ?? 'Tous');
  const [open, setOpen] = useState<number | null>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const visible = filter === 'Tous' ? items : items.filter((a) => a.category === filter);

  const close = useCallback(() => {
    setOpen(null);
    lastTrigger.current?.focus();
  }, []);
  const step = useCallback(
    (d: number) =>
      setOpen((i) =>
        i === null || visible.length === 0 ? i : (i + d + visible.length) % visible.length,
      ),
    [visible.length],
  );

  useEffect(() => {
    if (open === null) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close, step]);

  // À l'ouverture seulement : les flèches gardent le focus d'une photo à l'autre.
  const isOpen = open !== null;
  useEffect(() => {
    if (isOpen) closeRef.current?.focus();
  }, [isOpen]);

  const current = open !== null ? visible[open] : undefined;

  return (
    <section
      id={section.id}
      aria-label={section.label}
      className="relative bg-noir px-5 py-28 md:px-10 md:py-44"
    >
      <div className="mx-auto max-w-[100rem]">
        <SectionHeader
          section={section}
          title="Ce que la mémoire a retenu"
          titleClassName="text-[clamp(2.6rem,8vw,7.5rem)]"
        >
          <Reveal>
            <p className="max-w-xl md:ml-auto text-lg text-ivoire/60 md:text-xl">
              Souvenirs, événements, véhicules et moments marquants : les images qui racontent la
              famille.
            </p>
          </Reveal>
        </SectionHeader>

        <Reveal className="mt-14 md:mt-20">
          <div
            role="group"
            aria-label="Filtrer les archives"
            className="-mx-2 flex flex-wrap gap-x-1 gap-y-1"
          >
            {filters.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFilter(f);
                  setOpen(null);
                }}
                aria-pressed={filter === f}
                className={cn(
                  'relative px-3 py-3 text-xs uppercase tracking-[0.3em] transition-colors duration-300 active:scale-[0.96] md:px-4',
                  filter === f ? 'text-ivoire' : 'text-ivoire/40 hover:text-ivoire/80',
                )}
              >
                {f}
                {filter === f && (
                  <motion.span
                    layoutId="archive-filter"
                    className="absolute inset-x-3 bottom-1 h-px bg-or md:inset-x-4"
                    transition={{ duration: 0.6, ease: EASE }}
                  />
                )}
              </button>
            ))}
          </div>
        </Reveal>

        <LayoutGroup>
          <motion.ul
            layout
            className="relative mt-8 grid auto-rows-[9.375rem] grid-flow-dense grid-cols-2 gap-2 sm:auto-rows-[11.875rem] md:grid-cols-4 md:gap-3 lg:auto-rows-[14.375rem]"
          >
            <AnimatePresence mode="popLayout">
              {visible.map((a, i) => (
                <motion.li
                  key={a.id}
                  layout="position"
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: '0px 0px -8% 0px' }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.8, ease: EASE }}
                  className={cn('min-h-0', a.layout && LAYOUT[a.layout])}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      lastTrigger.current = e.currentTarget;
                      setOpen(i);
                    }}
                    aria-label={`Ouvrir : ${a.caption}`}
                    className="group relative block h-full w-full overflow-hidden bg-anthracite text-left photo-edge transition-transform duration-300 active:scale-[0.98]"
                  >
                    <Picture
                      photo={a.photo}
                      className="grayscale-[0.7] brightness-[0.72] contrast-[1.05] transition-[filter,scale,opacity] duration-[1100ms] ease-expo group-hover:scale-[1.06] group-hover:grayscale-0 group-hover:brightness-90"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 bg-linear-to-t from-noir/85 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100"
                    />
                    <span className="absolute inset-x-3 bottom-3 translate-y-1 opacity-0 transition-all duration-500 ease-expo group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 md:inset-x-4 md:bottom-4">
                      <span className="eyebrow block">{a.category}</span>
                      <span className="mt-1 block text-xs text-ivoire/80">{a.caption}</span>
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
      </div>

      {/* Visionneuse */}
      <AnimatePresence>
        {current && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={current.caption}
            className="fixed inset-0 z-[70] flex flex-col bg-noir/95 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            onClick={close}
          >
            <div
              className="flex items-center justify-between px-5 py-4 md:px-10"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="tnum eyebrow text-ivoire/50">
                {String((open ?? 0) + 1).padStart(2, '0')} /{' '}
                {String(visible.length).padStart(2, '0')}
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                className="px-3 py-3 text-xs uppercase tracking-[0.34em] text-ivoire/70 transition-colors hover:text-ivoire active:scale-[0.96]"
              >
                Fermer
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 md:px-24">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  className="relative max-h-full w-full max-w-5xl"
                  initial={{ opacity: 0, scale: 0.97, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.55, ease: EASE }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="aspect-[4/3] max-h-[68svh] w-full overflow-hidden bg-anthracite photo-edge">
                    <Picture photo={current.photo} eager />
                  </div>
                </motion.div>
              </AnimatePresence>

              {(['prev', 'next'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    step(dir === 'next' ? 1 : -1);
                  }}
                  aria-label={dir === 'next' ? 'Image suivante' : 'Image précédente'}
                  className={cn(
                    'absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center text-xl text-ivoire/60 transition-all duration-300 hover:text-ivoire active:scale-[0.92]',
                    dir === 'next' ? 'right-1 md:right-8' : 'left-1 md:left-8',
                  )}
                >
                  {dir === 'next' ? '→' : '←'}
                </button>
              ))}
            </div>

            <div className="px-5 py-6 text-center md:px-10" onClick={(e) => e.stopPropagation()}>
              <p className="eyebrow">{current.category}</p>
              <p className="mt-2 font-display text-2xl italic text-ivoire/85">{current.caption}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
