'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { Brand, Photo } from '@/config/types';
import { HeroBackdrop } from '@/components/ui/HeroBackdrop';
import { EASE } from '@/components/ui/motion';
import { Decode } from '@/components/ui/Decode';

export function Hero({ ready, brand, photo }: { ready: boolean; brand: Brand; photo: Photo }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.12]);
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '-22%']);
  const textOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const [first = '', second = ''] = brand.name.split(' ');
  const letters = first.toUpperCase().split('');

  return (
    <section
      ref={ref}
      id="accueil"
      aria-label="Accueil"
      className="relative isolate min-h-[100svh] overflow-hidden bg-noir"
    >
      {/* Photographie plein cadre, en parallaxe */}
      <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
        <HeroBackdrop photo={photo} y={bgY} scale={bgScale} />
      </div>

      <motion.div
        className="relative mx-auto flex min-h-[100svh] w-full max-w-[100rem] flex-col justify-end px-5 pb-10 pt-32 md:px-10 md:pb-14"
        style={{ y: textY, opacity: textOpacity }}
        initial="hide"
        animate={ready ? 'show' : 'hide'}
        transition={{ staggerChildren: 0.08, delayChildren: 0.2 }}
      >
        {brand.logo && (
          <motion.img
            src={brand.logo}
            alt={brand.name}
            className="mb-8 h-16 w-auto self-start"
            variants={{ hide: { opacity: 0 }, show: { opacity: 1, transition: { duration: 1.4 } } }}
          />
        )}

        <h1 className="font-display font-light leading-[0.84] text-ivoire" aria-label={brand.name}>
          <span
            aria-hidden
            className="flex overflow-hidden pb-[0.06em] text-[clamp(4.2rem,min(19.5vw,30svh),19rem)] uppercase tracking-[-0.01em]"
          >
            {letters.map((l, i) => (
              <motion.span
                key={i}
                className="inline-block"
                variants={{
                  hide: { y: '110%', opacity: 0 },
                  show: { y: '0%', opacity: 1, transition: { duration: 1.6, ease: EASE } },
                }}
              >
                <Decode text={l} active={ready} delay={500 + i * 110} duration={800} />
              </motion.span>
            ))}
          </span>
          <span
            aria-hidden
            className="block overflow-hidden pb-[0.2em] text-right text-[clamp(3.2rem,min(14.5vw,22svh),14rem)] italic leading-[1] text-ivoire/85 md:pr-[4vw]"
          >
            <motion.span
              className="inline-block"
              variants={{
                hide: { y: '110%', opacity: 0 },
                show: {
                  y: '0%',
                  opacity: 1,
                  transition: { duration: 1.7, ease: EASE, delay: 0.3 },
                },
              }}
            >
              <Decode text={second.toLowerCase()} active={ready} delay={900} duration={1300} />
            </motion.span>
          </span>
        </h1>

        {/* Devises */}
        <motion.div
          className="mt-10 grid items-end gap-8 border-t border-ivoire/15 pt-6 md:mt-14 md:grid-cols-[1fr_auto_1fr]"
          variants={{
            hide: { opacity: 0 },
            show: { opacity: 1, transition: { duration: 1.6, delay: 1 } },
          }}
        >
          <p className="eyebrow !tracking-[0.42em] !text-ivoire/80">
            <Decode text={brand.motto} active={ready} delay={700} />
          </p>
          <div
            aria-hidden
            className="relative hidden h-14 w-px overflow-hidden bg-ivoire/15 md:block"
          >
            <span className="absolute inset-0 bg-or animate-cue" />
          </div>
          <p className="font-display text-[clamp(1.5rem,2.6vw,2.4rem)] italic text-ivoire md:text-right">
            <Decode text={brand.tagline} active={ready} delay={900} />
          </p>
        </motion.div>
      </motion.div>
    </section>
  );
}
