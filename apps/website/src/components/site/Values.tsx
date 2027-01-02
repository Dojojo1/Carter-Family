'use client';

import { useState } from 'react';
import type { Pillar, SectionMeta } from '@/config/types';
import { Picture } from '@/components/ui/Picture';
import { Reveal, SectionHeader } from '@/components/ui/motion';
import { cn } from '@/utils/cn';

export function Values({ section, values }: { section: SectionMeta; values: Pillar[] }) {
  const [active, setActive] = useState(0);

  return (
    <section id={section.id} aria-label={section.label} className="relative bg-noir py-28 md:py-44">
      <div className="mx-auto max-w-[100rem] px-5 md:px-10">
        <SectionHeader section={section} variant="center" title="Trois piliers,|une seule parole">
          <Reveal>
            <p className="max-w-xl text-lg text-ivoire/60 md:text-xl">
              Ce qui ne se négocie pas. Ce qui tient la famille debout lorsque le reste vacille.
            </p>
          </Reveal>
        </SectionHeader>
      </div>

      <div aria-hidden className="mx-auto mt-14 h-20 w-px bg-or/50 md:h-28" />

      <Reveal y={40} className="mt-0">
        <div className="flex flex-col gap-px bg-ivoire/10 lg:h-[80vh] lg:min-h-[38.75rem] lg:flex-row">
          {values.map((v, i) => (
            <article
              key={v.title}
              tabIndex={0}
              data-active={active === i}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className={cn(
                'group relative flex min-h-[62svh] cursor-default flex-col justify-between overflow-hidden bg-noir p-6 outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-or/70 md:p-10 lg:p-7 xl:p-10',
                'lg:min-h-0 lg:basis-0 lg:transition-[flex-grow] lg:duration-[900ms] lg:ease-expo',
                active === i ? 'lg:grow-[2.8]' : 'lg:grow-[1]',
              )}
            >
              <div aria-hidden className="absolute inset-0">
                <div className="h-full w-full scale-105 brightness-[0.5] transition-[filter,scale] duration-[1200ms] ease-expo lg:grayscale lg:brightness-[0.3] lg:group-data-[active=true]:scale-100 lg:group-data-[active=true]:grayscale-0 lg:group-data-[active=true]:brightness-[0.6]">
                  <Picture photo={v.photo} />
                </div>
                <div className="absolute inset-0 bg-bordeaux/45 mix-blend-multiply transition-opacity duration-[900ms] lg:opacity-0 lg:group-data-[active=true]:opacity-100" />
                <div className="absolute inset-0 bg-linear-to-t from-noir via-noir/30 to-transparent" />
              </div>

              <span className="relative font-display text-3xl italic text-or/80">{v.n}</span>

              <div className="relative overflow-hidden">
                <h3
                  className={cn(
                    'font-display text-[clamp(2.8rem,5.4vw,5.2rem)] font-light lg:text-[min(4vw,5.2rem)] leading-none transition-colors duration-700',
                    active === i ? 'text-ivoire' : 'text-ivoire lg:text-ivoire/55',
                  )}
                >
                  {v.title}
                </h3>
                <div className="mt-5 h-px w-12 bg-or/70 transition-[width] duration-700 ease-expo lg:w-6 lg:group-data-[active=true]:w-24" />
                <p className="mt-5 max-w-sm text-[0.95rem] text-ivoire/70 transition-all duration-700 ease-expo lg:w-[22rem] lg:translate-y-3 lg:opacity-0 lg:group-data-[active=true]:translate-y-0 lg:group-data-[active=true]:opacity-100 lg:group-data-[active=true]:delay-200">
                  {v.text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
