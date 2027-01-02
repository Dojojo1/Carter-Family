'use client';

import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { SectionMeta, VitrineContent } from '@/config/types';
import { hasSeenIntro, markIntroSeen } from '@/utils/introMemory';
import { useIsomorphicLayoutEffect } from '@/utils/useIsomorphicLayoutEffect';
import { Intro } from '@/components/intro/Intro';
import { Nav } from '@/components/site/Nav';
import { Hero } from '@/components/site/Hero';
import { Story } from '@/components/site/Story';
import { Values } from '@/components/site/Values';
import { Family } from '@/components/site/Family';
import { Heritage } from '@/components/site/Heritage';
import { Activities } from '@/components/site/Activities';
import { Archives } from '@/components/site/Archives';
import { PrivateSpace } from '@/components/site/PrivateSpace';
import { Footer } from '@/components/site/Footer';

const EMPTY: SectionMeta = { id: '', n: '', label: '' };

/**
 * Expérience complète : page d'entrée, traversée, puis site vitrine.
 * Contenu transmis par le composant de page Next.js (ou par l'aperçu Vite).
 */
export function Vitrine({ content }: { content: VitrineContent }) {
  // Le premier rendu (serveur comme client) affiche toujours l'introduction.
  // La mémorisation n'est lue qu'après le montage, avant le premier affichage : pas de clignotement.
  const [showIntro, setShowIntro] = useState(true);
  const [ready, setReady] = useState(false);

  useIsomorphicLayoutEffect(() => {
    if (hasSeenIntro()) {
      setReady(true);
      setShowIntro(false);
    }
  }, []);

  // Le site ne défile pas tant que l'introduction est affichée.
  useEffect(() => {
    const root = document.documentElement;
    if (!showIntro) return;
    root.style.overflow = 'hidden';
    // L'introduction se dissout sur l'accueil : sans cela, le navigateur remet la page là où elle
    // était avant le rechargement (« Revoir l'introduction » finissait sur le pied de page).
    const restoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => {
      root.style.overflow = '';
      history.scrollRestoration = restoration;
    };
  }, [showIntro]);

  const section = (id: string) => content.sections.find((s) => s.id === id) ?? EMPTY;

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#contenu"
        tabIndex={showIntro ? -1 : undefined}
        className="fixed left-4 top-4 z-[200] -translate-y-24 bg-ivoire px-4 py-3 text-xs uppercase tracking-[0.2em] text-noir transition-transform focus:translate-y-0"
      >
        Aller au contenu
      </a>

      <div inert={showIntro} aria-hidden={showIntro || undefined}>
        <Nav ready={ready} brand={content.brand} sections={content.sections} />
        <main id="contenu">
          <Hero ready={ready} brand={content.brand} photo={content.cover.hero} />
          <Story section={section('histoire')} content={content.story} />
          <Values section={section('valeurs')} values={content.values} />
          <Family section={section('famille')} members={content.members} />
          <Heritage section={section('heritage')} content={content.heritage} />
          <Activities section={section('activites')} activities={content.activities} />
          <Archives
            section={section('archives')}
            filters={content.archiveFilters}
            items={content.archives}
          />
          <PrivateSpace section={section('prive')} />
        </main>
        <Footer brand={content.brand} sections={content.sections} />
      </div>

      {showIntro && (
        <Intro
          cover={content.cover}
          tunnel={content.tunnel}
          brand={content.brand}
          onReveal={() => {
            markIntroSeen();
            setReady(true);
          }}
          onDone={() => setShowIntro(false)}
        />
      )}
    </MotionConfig>
  );
}
