'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import type { SectionMeta } from '@/config/types';
import { EASE, Heading, Reveal } from '@/components/ui/motion';

/** Accès discret au futur espace de gestion — aucune authentification à cette étape. */
export function PrivateSpace({ section }: { section: SectionMeta }) {
  const [notice, setNotice] = useState(false);

  return (
    <section
      id={section.id}
      aria-label={section.label}
      className="relative isolate overflow-hidden bg-noir px-5 py-28 md:px-10 md:py-44"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 -z-10 h-[90%] bg-[radial-gradient(ellipse_70%_80%_at_50%_100%,rgba(72,21,29,0.7),transparent)]"
      />
      <motion.div
        aria-hidden
        className="absolute left-1/2 top-0 h-24 w-px origin-top bg-linear-to-b from-transparent to-or/60 md:h-40"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.8, ease: EASE }}
      />

      <div className="mx-auto flex max-w-2xl flex-col items-center pt-20 text-center md:pt-32">
        <Heading text="Réservé|~aux nôtres" className="text-[clamp(2.8rem,7vw,6rem)]" />

        <Reveal delay={0.1}>
          <p className="mt-8 max-w-md text-base text-ivoire/60 md:text-lg">
            Certaines portes ne s’ouvrent que de l’intérieur. L’espace de gestion de la famille sera
            accessible ici, aux membres autorisés.
          </p>
        </Reveal>

        <Reveal delay={0.2} className="mt-12">
          <button
            type="button"
            onClick={() => setNotice(true)}
            aria-describedby="prive-notice"
            className="inline-flex h-14 items-center gap-4 border border-ivoire/25 px-8 text-xs uppercase tracking-[0.4em] text-ivoire transition-all duration-500 ease-expo hover:border-or hover:tracking-[0.5em] active:scale-[0.96]"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-4 text-or"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.2}
            >
              <rect x="5" y="10.5" width="14" height="9.5" rx="1" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
            Accès réservé
          </button>
          <p id="prive-notice" aria-live="polite" className="mt-5 h-5 text-xs text-ivoire/50">
            {notice ? 'Cet espace ouvrira prochainement.' : ''}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
