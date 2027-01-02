'use client';

import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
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

/** Libellé court pour la barre : « Notre histoire » → « Histoire ». */
function shortLabel(label: string) {
  const short = label.replace(/^(notre|nos|la|les|le|l’|l')\s*/i, '');
  return short.charAt(0).toUpperCase() + short.slice(1);
}

/** Sections reprises dans la barre (l'accueil passe par le logo, l'espace privé par « Gestion »). */
const HIDDEN_IN_BAR = new Set(['accueil', 'prive']);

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
  const links = useMemo(() => sections.filter((s) => !HIDDEN_IN_BAR.has(s.id)), [sections]);
  const active = useScrollSpy(ids);
  const current = sections.find((s) => s.id === active) ?? sections[0];
  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useMotionValueEvent(scrollY, 'change', (v) => setSolid(v > 60));

  // Petit menu mobile : se ferme avec Échap ou un clic à l'extérieur.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!panelRef.current?.contains(target) && !toggleRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const navigate = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    goTo(id);
  };

  const linkClass = (id: string) =>
    cn(
      'relative py-3 text-[0.8rem] tracking-[0.08em] transition-colors duration-300',
      active === id ? 'text-ivoire' : 'text-ivoire/55 hover:text-ivoire',
    );

  return (
    <>
      {/* Barre : fond et progression de la lecture */}
      <motion.div
        aria-hidden
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-700',
          solid || open ? 'bg-noir/75 backdrop-blur-md' : 'bg-transparent',
        )}
        initial={{ opacity: 0 }}
        animate={{ opacity: ready ? 1 : 0 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.6 }}
      >
        <div className="h-16 md:h-20" />
        <motion.div className="h-px origin-left bg-or/70" style={{ scaleX: progress }} />
      </motion.div>

      {/* Contrôles : signature, section en cours, liens */}
      <motion.div
        className="pointer-events-none fixed inset-x-0 top-0 z-[60]"
        initial={{ opacity: 0, y: -12 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
        transition={{ duration: 1.2, ease: EASE, delay: 0.6 }}
      >
        <div className="mx-auto flex h-16 max-w-[100rem] items-center justify-between gap-6 px-5 md:h-20 md:px-10">
          <div className="flex items-center gap-8">
            <a
              href="#accueil"
              onClick={navigate('accueil')}
              aria-label={`${brand.name} — retour à l'accueil`}
              className="pointer-events-auto -ml-2 px-2 py-3 text-sm text-ivoire transition-[opacity,scale] duration-300 hover:opacity-75 active:scale-[0.97]"
            >
              <Wordmark brand={brand} />
            </a>

            <div className="hidden items-center gap-4 md:flex lg:hidden xl:flex" aria-live="polite">
              <span className="eyebrow tnum">{current?.n}</span>
              <span aria-hidden className="relative h-4 w-px overflow-hidden bg-ivoire/20">
                <span className="absolute inset-0 bg-or animate-cue" />
              </span>
              <span className="relative h-5 w-44 overflow-hidden text-xs uppercase tracking-[0.3em] text-ivoire/70">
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
          </div>

          {/* Liens discrets (grand écran) */}
          <nav
            aria-label="Navigation"
            className="pointer-events-auto hidden items-center gap-7 lg:flex"
          >
            {links.map((s) => (
              <a key={s.id} href={`#${s.id}`} onClick={navigate(s.id)} className={linkClass(s.id)}>
                {shortLabel(s.label)}
                <span
                  aria-hidden
                  className={cn(
                    'absolute inset-x-0 bottom-2 h-px origin-left bg-or transition-transform duration-500 ease-expo',
                    active === s.id ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </a>
            ))}
            <Link
              href="/gestion"
              className="ml-2 border border-or/40 px-4 py-2 text-[0.8rem] tracking-[0.08em] text-or transition-colors duration-300 hover:border-or hover:bg-or hover:text-noir"
            >
              Gestion
            </Link>
          </nav>

          {/* Bouton du petit menu (téléphone et tablette) */}
          <button
            ref={toggleRef}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="group pointer-events-auto -mr-3 flex items-center gap-4 px-3 py-3 text-xs uppercase tracking-[0.36em] text-ivoire transition-transform duration-200 active:scale-[0.96] lg:hidden"
          >
            <span aria-hidden className="hidden sm:inline">
              {open ? 'Fermer' : 'Menu'}
            </span>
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

        {/* Petit menu déroulant, aligné à droite */}
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              id="menu"
              className="pointer-events-auto absolute right-5 top-full w-56 border border-ivoire/10 bg-noir/95 py-2 backdrop-blur-md md:right-10 lg:hidden"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              <nav aria-label="Navigation" className="flex flex-col">
                {links.map((s) => (
                  <a
                    key={s.id}
                    href={`#${s.id}`}
                    onClick={navigate(s.id)}
                    className={cn(
                      'flex items-baseline gap-3 px-5 py-2.5 text-sm transition-colors duration-300',
                      active === s.id ? 'text-ivoire' : 'text-ivoire/60 hover:text-ivoire',
                    )}
                  >
                    <span
                      className={cn(
                        'tnum text-[0.65rem]',
                        active === s.id ? 'text-or' : 'text-ivoire/30',
                      )}
                    >
                      {s.n}
                    </span>
                    {shortLabel(s.label)}
                  </a>
                ))}
                <Link
                  href="/gestion"
                  onClick={() => setOpen(false)}
                  className="mx-5 mb-2 mt-3 border border-or/40 px-4 py-2 text-center text-sm text-or transition-colors duration-300 hover:bg-or hover:text-noir"
                >
                  Gestion
                </Link>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
