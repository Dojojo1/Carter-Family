'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { HeritageContent, SectionMeta } from '@/config/types';
import { Reveal, RevealPhoto, SectionHeader } from '@/components/ui/motion';

export function Heritage({ section, content }: { section: SectionMeta; content: HeritageContent }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  // Déplacement en pixels : le mot arrive entier (« HÉRITAGE — ») puis glisse vers la gauche.
  const marquee = useTransform(scrollYProgress, [0, 1], [320, -980]);
  const detailY = useTransform(scrollYProgress, [0, 1], ['14%', '-14%']);

  return (
    <section
      ref={ref}
      id={section.id}
      aria-label={section.label}
      className="relative overflow-hidden bg-noir py-28 md:py-44"
    >
      {/* Mot géant en contour, piloté par le défilement */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-14 select-none whitespace-nowrap font-display text-[clamp(6rem,20vw,18rem)] font-light uppercase leading-none outline-stroke will-change-transform md:top-16"
        style={{ x: marquee }}
      >
        Héritage — Transmission — Héritage
      </motion.div>

      <div className="relative mx-auto max-w-[100rem] px-5 pt-20 md:px-10 md:pt-48">
        <SectionHeader
          section={section}
          title={content.title}
          className="max-w-5xl"
          titleClassName="text-[clamp(2.4rem,5.6vw,5rem)]"
        />

        <div className="mt-20 grid gap-20 lg:mt-32 lg:grid-cols-12 lg:gap-10">
          {/* Photographies superposées */}
          <div className="relative mb-10 lg:col-span-6 lg:mb-0">
            <RevealPhoto
              photo={content.photos.main}
              from="left"
              className="aspect-[5/6] w-[88%] photo-edge"
              imgClassName="brightness-[0.78] saturate-[0.8] contrast-[1.05]"
            />
            <motion.div
              style={{ y: detailY }}
              className="absolute -bottom-10 right-0 w-[42%] md:-bottom-16"
            >
              <RevealPhoto
                photo={content.photos.detail}
                from="bottom"
                className="aspect-[4/5] w-full shadow-[0_1.875rem_5rem_-1.25rem_rgba(0,0,0,0.9)] photo-edge"
                imgClassName="brightness-[0.85]"
              />
            </motion.div>
          </div>

          {/* Texte, citation, piliers */}
          <div className="flex flex-col gap-14 lg:col-span-5 lg:col-start-8 lg:pt-16">
            <Reveal>
              <p className="text-lg leading-relaxed text-ivoire/65 md:text-xl">{content.text}</p>
            </Reveal>

            <Reveal delay={0.1}>
              <blockquote className="border-l border-bordeaux pl-6 md:pl-8">
                <p className="font-display text-[clamp(1.7rem,3vw,2.6rem)] italic leading-[1.2] text-ivoire">
                  « {content.quote} »
                </p>
              </blockquote>
            </Reveal>

            <dl className="border-t border-ivoire/12">
              {content.pillars.map((p, i) => (
                <Reveal key={p.title} delay={i * 0.08}>
                  <div className="group border-b border-ivoire/12 py-6 transition-colors duration-500 hover:border-or/40">
                    <dt className="font-display text-3xl text-ivoire transition-transform duration-500 ease-expo group-hover:translate-x-2 md:text-4xl">
                      <span className="tnum eyebrow mr-4 align-middle font-sans">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {p.title}
                    </dt>
                    <dd className="mt-2 max-w-sm pl-10 text-sm text-ivoire/55 md:text-base">
                      {p.text}
                    </dd>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
