'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { Activity, SectionMeta } from '@/config/types';
import { Picture } from '@/components/ui/Picture';
import { EASE, Reveal, SectionHeader } from '@/components/ui/motion';
import { cn } from '@/utils/cn';

export function Activities({
  section,
  activities,
}: {
  section: SectionMeta;
  activities: Activity[];
}) {
  const [active, setActive] = useState(0);
  const current = activities[active] ?? activities[0];
  if (!current) return null;

  return (
    <section
      id={section.id}
      aria-label={section.label}
      className="relative bg-noir px-5 py-28 md:px-10 md:py-44"
    >
      <div className="mx-auto max-w-[100rem]">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <SectionHeader
            section={section}
            title="Une présence,|jamais un bruit"
            titleClassName="text-[clamp(2.25rem,4.8vw,4.4rem)]"
            className="lg:col-span-7"
          />
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:pb-2">
            <p className="max-w-xl text-lg text-ivoire/60 md:text-xl">
              Les activités publiques de la famille dans l’univers de la ville.
            </p>
          </Reveal>
        </div>

        <div className="mt-20 grid gap-12 lg:mt-32 lg:grid-cols-12 lg:gap-16">
          <ul className="border-t border-ivoire/12 lg:col-span-7">
            {activities.map((a, i) => (
              <li key={a.n} className="border-b border-ivoire/12">
                <Reveal delay={i * 0.06} y={16}>
                  <button
                    type="button"
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => setActive(i)}
                    aria-pressed={active === i}
                    className="group grid w-full grid-cols-[auto_1fr_auto] items-baseline gap-x-5 gap-y-2 py-7 text-left md:gap-x-8 md:py-9"
                  >
                    <span
                      className={cn(
                        'tnum eyebrow transition-colors duration-500',
                        active === i ? 'text-or' : 'text-ivoire/35',
                      )}
                    >
                      {a.n}
                    </span>
                    <span
                      className={cn(
                        'font-display text-[clamp(1.9rem,4vw,3.4rem)] leading-[1.05] transition-all duration-700 ease-expo',
                        active === i ? 'translate-x-3 text-ivoire' : 'text-ivoire/45',
                      )}
                    >
                      {a.title}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        'text-xl transition-all duration-700 ease-expo',
                        active === i
                          ? 'translate-x-0 text-or opacity-100'
                          : '-translate-x-3 opacity-0',
                      )}
                    >
                      →
                    </span>
                    <span
                      className={cn(
                        // Ordinateur : la place du texte est réservée, la liste ne bouge pas sous le curseur.
                        'col-start-2 grid text-sm text-ivoire/60 transition-all duration-700 ease-expo md:text-base lg:grid-rows-[1fr]',
                        active === i
                          ? 'translate-x-3 grid-rows-[1fr] opacity-100'
                          : 'grid-rows-[0fr] opacity-0 lg:opacity-40',
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block max-w-md">{a.text}</span>
                        <span className="mt-5 block aspect-[16/9] w-full max-w-sm overflow-hidden photo-edge lg:hidden">
                          <Picture photo={a.photo} className="brightness-[0.8] saturate-[0.8]" />
                        </span>
                      </span>
                    </span>
                  </button>
                </Reveal>
              </li>
            ))}
          </ul>

          {/* Aperçu photographique (ordinateur) */}
          <div className="relative hidden lg:col-span-5 lg:block">
            <div className="sticky top-[16vh]">
              <div className="relative aspect-[4/5] overflow-hidden bg-anthracite photo-edge">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={active}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.1 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.1, ease: EASE }}
                  >
                    <Picture
                      photo={current.photo}
                      eager
                      className="brightness-[0.78] saturate-[0.8] contrast-[1.05]"
                    />
                  </motion.div>
                </AnimatePresence>
                <div aria-hidden className="absolute inset-0 bg-bordeaux/20 mix-blend-multiply" />
              </div>
              <p className="tnum mt-4 text-xs uppercase tracking-[0.3em] text-ivoire/40">
                {current.n} — {current.title}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
