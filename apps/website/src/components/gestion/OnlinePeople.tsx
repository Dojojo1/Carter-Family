'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';
import { Icon } from './Icon';

const EVERY_MS = 15_000;

type Person = { id: string; name: string; avatarId: string | null };

/** Dernière liste lue : une page qui s'ouvre l'affiche tout de suite, sans attendre. */
let lastKnown: Person[] | null = null;

/**
 * Qui est sur la gestion en ce moment (ADR 0031) : un petit carré, point vert et nombre ; au clic,
 * un cadre s'ouvre sur le côté avec la photo et le nom de chacun. Relu toutes les 15 s, seulement
 * quand l'onglet est visible.
 */
export function OnlinePeople() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let busy = false;
    const load = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch('/api/live/online', { cache: 'no-store' });
        if (response.ok) setPeople((lastKnown = (await response.json()) as Person[]));
      } catch {
        // hors ligne : on réessaie au prochain tour
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(load, EVERY_MS);
    document.addEventListener('visibilitychange', load);
    // la page vient de se signaler en ligne : première lecture un peu après son arrivée
    const first = window.setTimeout(
      () => {
        if (lastKnown) setPeople(lastKnown);
        void load();
      },
      lastKnown ? 0 : 1500,
    );
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(first);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  if (people === null) return null;

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="online-people"
        aria-label={`${people.length} en ligne`}
        className={cn(
          'flex h-8 items-center gap-2 rounded-lg border px-2.5 font-console text-[0.8rem] tabular-nums transition-[border-color,color] duration-150',
          open ? 'border-white/25 text-ink' : 'border-white/10 text-mute hover:text-ink',
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-ok" />
        {people.length}
      </button>

      {createPortal(
        <>
          <div
            aria-hidden
            onClick={() => setOpen(false)}
            className={cn(
              'fixed inset-0 z-40 bg-black/40 transition-opacity duration-300',
              open ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
          />
          <aside
            id="online-people"
            aria-label="En ligne"
            aria-hidden={!open}
            inert={!open}
            className={cn(
              'fixed bottom-4 right-4 top-4 z-50 flex w-[min(20rem,calc(100%-2rem))] flex-col overflow-hidden rounded-[1.125rem] border border-line bg-raised font-gestion text-ink shadow-[0_1.5rem_4rem_-1rem_rgba(0,0,0,0.9)]',
              'transition-[translate,opacity] duration-300 ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none',
              open ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-8 opacity-0',
            )}
          >
            <header className="flex h-16 flex-none items-center justify-between border-b border-line pl-5 pr-3">
              <h2 className="flex items-center gap-2.5 text-[0.72rem] uppercase tracking-[0.18em] text-mute">
                <span className="size-2 rounded-full bg-ok" />
                En ligne · <span className="tabular-nums text-ink">{people.length}</span>
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fermer"
                className="grid size-10 place-items-center rounded-full text-mute transition-[color] duration-150 hover:text-ink"
              >
                <Icon name="close" className="size-5" />
              </button>
            </header>
            {people.length === 0 ? (
              <p className="px-5 py-4 text-sm text-mute">Personne pour l’instant.</p>
            ) : (
              <ul className="flex-1 overflow-y-auto py-2">
                {people.map((p) => (
                  <li key={p.id} className="flex items-center gap-3.5 px-5 py-2.5">
                    <span className="relative shrink-0">
                      {p.avatarId ? (
                        <Image
                          src={imageUrl(p.avatarId)}
                          alt=""
                          width={44}
                          height={44}
                          unoptimized
                          className="size-11 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
                        />
                      ) : (
                        <span className="grid size-11 place-items-center rounded-full bg-line/50 font-didone text-[1.1rem] uppercase text-accent">
                          {p.name.slice(0, 1)}
                        </span>
                      )}
                      <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-raised bg-ok" />
                    </span>
                    <span className="truncate text-[0.95rem]">{p.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </>,
        document.body,
      )}
    </>
  );
}
