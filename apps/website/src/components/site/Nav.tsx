'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import type { Brand, SectionMeta } from '@/config/types';
import { Wordmark } from '@/components/ui/Wordmark';
import { EASE } from '@/components/ui/motion';
import { cn } from '@/utils/cn';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Défilement doux vers une section. */
export function goTo(id: string) {
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

function useScrollSpy(ids: string[]) {
  const [active, setActive] = useState(ids[0] ?? '');
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [ids]);
  return active;
}

export function Nav({
  ready,
  brand,
  sections,
}: {
  ready: boolean;
  brand: Brand;
  sections: SectionMeta[];
}) {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const ids = useMemo(() => sections.map((s) => s.id), [sections]);
  const active = useScrollSpy(ids);
  const current = sections.find((s) => s.id === active) ?? sections[0];
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  useMotionValueEvent(scrollY, 'change', (v) => setSolid(v > 60));

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    const t = window.setTimeout(() => firstLink.current?.focus(), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      root.style.overflow = previous;
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const navigate = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    const wasOpen = open;
    setOpen(false);
    window.setTimeout(() => goTo(id), wasOpen ? 180 : 0);
  };

  return (
    <>
      {/* Barre : fond et progression de la lecture */}
      <motion.div
        aria-hidden
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-700',
          solid && !open ? 'bg-noir/75 backdrop-blur-md' : 'bg-transparent',
        )}
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.6 }}
      >
        <motion.div className="h-px origin-left bg-or/70" style={{ scaleX: progress }} />
      </motion.div>

      {/* Contrôles : signature, section en cours, menu */}
      <motion.div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60]"
        initial={{ opacity: 0, y: -12 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.6 }}
      >
        <div className="mx-auto grid h-16 max-w-[1600px] grid-cols-[1fr_auto] items-center px-5 md:h-20 md:grid-cols-[1fr_auto_1fr] md:px-10">
          <a
            href="#accueil"
            onClick={navigate('accueil')}
            aria-label={`${brand.name} — retour à l'accueil`}
            className="pointer-events-auto -ml-2 justify-self-start px-2 py-3 text-sm text-ivoire transition-[opacity,transform] duration-300 hover:opacity-75 active:scale-[0.97]"
          >
            <Wordmark brand={brand} />
          </a>

          <div className={cn('hidden items-center gap-4 md:flex', open && 'invisible')}>
            <span className="eyebrow tnum">{current?.n}</span>
            <span aria-hidden className="relative h-4 w-px overflow-hidden bg-ivoire/20">
              <span className="absolute inset-0 bg-or animate-cue" />
            </span>
            <span className="relative h-5 w-48 overflow-hidden text-xs uppercase tracking-[0.3em] text-ivoire/70">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={current?.id}
                  className="absolute inset-0 whitespace-nowrap"
                  initial={{ y: 12, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -12, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                >
                  {current?.label}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu"
            className="group pointer-events-auto -mr-3 flex items-center gap-4 justify-self-end px-3 py-3 text-xs uppercase tracking-[0.36em] text-ivoire transition-transform duration-200 active:scale-[0.96]"
          >
            <span className="hidden sm:inline">{open ? 'Fermer' : 'Menu'}</span>
            <span aria-hidden className="relative block h-3 w-8">
              <span
                className={cn(
                  'absolute left-0 h-px bg-ivoire transition-all duration-500 ease-expo',
                  open ? 'top-1/2 w-8 rotate-45' : 'top-0 w-8 group-hover:w-5',
                )}
              />
              <span
                className={cn(
                  'absolute left-0 h-px bg-ivoire transition-all duration-500 ease-expo',
                  open ? 'top-1/2 w-8 -rotate-45' : 'bottom-0 w-5 group-hover:w-8',
                )}
              />
            </span>
          </button>
        </div>
      </motion.div>

      {/* Menu plein écran */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-0 z-[55] flex flex-col justify-center overflow-y-auto bg-noir/[0.97] px-5 pb-10 pt-24 backdrop-blur-xl md:px-10"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-1/3 -left-1/4 size-[80vmax] rounded-full bg-[radial-gradient(closest-side,rgba(72,21,29,0.5),transparent)]"
            />
            <div className="relative mx-auto grid w-full max-w-[1600px] gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
              <ul className="flex flex-col">
                {sections.map((s, i) => (
                  <li
                    key={s.id}
                    className="overflow-hidden border-b border-ivoire/10 first:border-t"
                  >
                    <motion.a
                      ref={i === 0 ? firstLink : undefined}
                      href={`#${s.id}`}
                      onClick={navigate(s.id)}
                      className="group flex items-baseline gap-5 py-[0.4rem] md:gap-8 md:py-2"
                      initial={{ y: '105%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '105%' }}
                      transition={{ duration: 0.9, ease: EASE, delay: 0.25 + i * 0.05 }}
                    >
                      <span
                        className={cn(
                          'tnum w-8 text-xs tracking-[0.3em] transition-colors duration-300',
                          active === s.id ? 'text-or' : 'text-ivoire/35 group-hover:text-or',
                        )}
                      >
                        {s.n}
                      </span>
                      <span className="font-display text-[clamp(1.8rem,4.4vw,3.4rem)] font-light leading-[1.1] text-ivoire transition-all duration-500 ease-expo group-hover:translate-x-3 group-hover:italic group-hover:text-ivoire/80">
                        {s.label}
                      </span>
                    </motion.a>
                  </li>
                ))}
              </ul>
              <motion.div
                className="max-w-xs text-sm text-ivoire/50 lg:pb-3 lg:text-right"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.8, duration: 1 }}
              >
                <p className="font-display text-2xl italic text-ivoire/80">{brand.tagline}</p>
                <p className="mt-3 text-xs uppercase tracking-[0.38em] text-or/80">{brand.motto}</p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
