'use client';

import type { Member, SectionMeta } from '@/config/types';
import { ParallaxPhoto, Reveal, SectionHeader } from '@/components/ui/motion';
import { cn } from '@/utils/cn';

export function Family({ section, members }: { section: SectionMeta; members: Member[] }) {
  return (
    <section
      id={section.id}
      aria-label={section.label}
      className="relative bg-noir px-5 py-28 md:px-10 md:py-44"
    >
      <div className="mx-auto max-w-[100rem]">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <SectionHeader
            section={section}
            variant="right"
            title="Des visages,|~des responsabilités"
            className="lg:order-2 lg:col-span-8"
          />
          <Reveal className="lg:order-1 lg:col-span-4 lg:pb-3">
            <p className="max-w-sm text-base text-ivoire/60 md:text-lg">
              Chaque membre porte une part de la famille. Un visage, un nom, un rôle : personne
              n’est là par hasard.
            </p>
          </Reveal>
        </div>

        <ul className="mt-20 grid grid-cols-2 gap-x-4 gap-y-14 md:mt-32 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-24">
          {members.map((m, i) => (
            <li
              key={i}
              className={cn(
                i % 2 === 1 && 'max-lg:mt-12',
                i % 3 === 1 && 'lg:mt-28',
                i % 3 === 2 && 'lg:mt-10',
              )}
            >
              <Reveal y={50} delay={(i % 3) * 0.08}>
                <figure className="group">
                  <div className="relative">
                    <ParallaxPhoto
                      photo={m.photo}
                      amount={7}
                      className="aspect-[4/5] photo-edge"
                      imgClassName="grayscale-[0.9] contrast-[1.08] brightness-[0.82] transition-[filter,scale,opacity] duration-[900ms] ease-expo group-hover:scale-[1.03] group-hover:grayscale-0 group-hover:brightness-95"
                    />
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-bordeaux/25 mix-blend-multiply transition-opacity duration-700 group-hover:opacity-0"
                    />
                    <span
                      aria-hidden
                      className="tnum absolute left-3 top-3 font-display text-lg italic text-ivoire/80 md:left-5 md:top-4"
                    >
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <figcaption className="mt-5">
                    <div className="mb-4 h-px w-8 bg-or/60 transition-[width] duration-700 ease-expo group-hover:w-full" />
                    <p className="font-display text-2xl text-ivoire md:text-3xl">{m.name}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.28em] text-ivoire/50">
                      {m.role}
                    </p>
                  </figcaption>
                </figure>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
