'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SectionMeta, StoryContent } from '@/config/types';
import { Picture } from '@/components/ui/Picture';
import { EASE, Reveal, RevealPhoto, SectionHeader } from '@/components/ui/motion';

export function Story({ section, content }: { section: SectionMeta; content: StoryContent }) {
  const [active, setActive] = useState(0);
  const current = content.chapters[active] ?? content.chapters[0];
  if (!current) return null;

  return (
    <section
      id={section.id}
      aria-label={section.label}
      className="relative bg-noir px-5 py-28 md:px-10 md:py-44"
    >
      <div className="mx-auto max-w-[1600px]">
        <SectionHeader section={section} title="Une famille avant|>~d'être un nom">
          <Reveal>
            <p className="max-w-xl text-lg text-ivoire/60 md:text-xl">{content.intro}</p>
          </Reveal>
        </SectionHeader>

        <div className="mt-20 grid gap-16 lg:mt-32 lg:grid-cols-12 lg:gap-10">
          {/* Cadre fixe (ordinateur) : la photographie suit le chapitre en cours */}
          <div className="relative hidden lg:col-span-5 lg:block">
            <div className="sticky top-[14vh]">
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-anthracite photo-edge">
                <AnimatePresence initial={false}>
                  <motion.div
                    key={active}
                    className="absolute inset-0"
                    initial={{ opacity: 0, scale: 1.12, clipPath: 'inset(0 0 100% 0)' }}
                    animate={{ opacity: 1, scale: 1, clipPath: 'inset(0 0 0% 0)' }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.3, ease: EASE }}
                  >
                    <Picture
                      photo={current.photo}
                      className="brightness-[0.8] saturate-[0.8] contrast-[1.05]"
                    />
                  </motion.div>
                </AnimatePresence>
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(8,8,8,0.55)_100%)]"
                />
              </div>
              <div className="mt-5 flex items-center justify-between text-xs uppercase tracking-[0.3em] text-ivoire/45">
                <span className="tnum">Chapitre {current.n} / III</span>
                <span>{current.title}</span>
              </div>
            </div>
          </div>

          {/* Chapitres */}
          <div className="lg:col-span-6 lg:col-start-7">
            {content.chapters.map((c, i) => (
              <motion.article
                key={c.n}
                className="flex flex-col justify-center gap-8 py-10 first:pt-0 lg:min-h-[85vh] lg:py-0"
                onViewportEnter={() => setActive(i)}
                viewport={{ margin: '-45% 0px -45% 0px' }}
              >
                <RevealPhoto
                  photo={c.photo}
                  className="aspect-[4/3] w-full photo-edge lg:hidden"
                  imgClassName="brightness-[0.8] saturate-[0.8]"
                />
                <Reveal>
                  <p className="font-display text-7xl italic leading-none text-or/70 md:text-8xl">
                    {c.n}
                  </p>
                </Reveal>
                <Reveal delay={0.1}>
                  <h3 className="font-display text-4xl text-ivoire md:text-6xl">{c.title}</h3>
                </Reveal>
                <Reveal delay={0.2}>
                  <p className="max-w-lg text-base leading-relaxed text-ivoire/65 md:text-lg">
                    {c.text}
                  </p>
                </Reveal>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
