'use client';

import type { Brand, SectionMeta } from '@/config/types';
import { Wordmark } from '@/components/ui/Wordmark';
import { INTRO_KEY } from '@/utils/introMemory';
import { goTo } from './Nav';

export function Footer({ brand, sections }: { brand: Brand; sections: SectionMeta[] }) {
  const replay = () => {
    try {
      localStorage.removeItem(INTRO_KEY);
    } catch {
      /* stockage indisponible */
    }
    window.location.reload();
  };

  return (
    <footer className="relative border-t border-ivoire/10 bg-noir px-5 pb-10 pt-16 md:px-10">
      <div className="mx-auto grid max-w-[100rem] gap-12 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <Wordmark brand={brand} className="text-lg" />
          <p className="mt-6 font-display text-2xl italic text-ivoire/70">{brand.tagline}</p>
          <p className="mt-3 text-xs uppercase tracking-[0.38em] text-or/80">{brand.motto}</p>
        </div>
        <nav aria-label="Pied de page">
          <ul className="flex flex-wrap gap-x-1 md:justify-end">
            {sections.slice(1).map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    goTo(s.id);
                  }}
                  className="inline-block px-2 py-2.5 text-xs uppercase tracking-[0.26em] text-ivoire/45 transition-colors duration-300 hover:text-ivoire"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="mx-auto mt-14 flex max-w-[100rem] flex-col gap-3 border-t border-ivoire/10 pt-6 text-xs text-ivoire/35 md:flex-row md:items-center md:justify-between">
        <p>
          © {new Date().getFullYear()} {brand.name} — univers fictif de jeu de rôle. Visuels
          provisoires, à remplacer par les archives de la famille.
        </p>
        <button
          type="button"
          onClick={replay}
          className="w-fit py-2 uppercase tracking-[0.26em] transition-colors duration-300 hover:text-ivoire"
        >
          Revoir l’introduction
        </button>
      </div>
    </footer>
  );
}
