'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';

const EVERY_MS = 15_000;

type Person = { id: string; name: string; avatarId: string | null };

/** Dernière liste lue : une page qui s'ouvre l'affiche tout de suite, sans attendre. */
let lastKnown: Person[] | null = null;

/**
 * Qui est sur la gestion en ce moment (ADR 0031) : un petit carré, point vert et nombre, qui
 * déplie la liste (photo et nom). Relue toutes les 15 s, seulement quand l'onglet est visible.
 */
export function OnlinePeople() {
  const [people, setPeople] = useState<Person[] | null>(lastKnown);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
    // première lecture un peu après l'arrivée : la page vient de se signaler en ligne
    const first = window.setTimeout(load, lastKnown ? 0 : 1500);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(first);
      document.removeEventListener('visibilitychange', load);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [open]);

  if (people === null) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${people.length} en ligne`}
        className={cn(
          'flex h-8 items-center gap-2 rounded-lg border px-2.5 font-console text-[0.8rem] tabular-nums transition-[border-color,color] duration-150',
          open ? 'border-white/25 text-ink' : 'border-white/10 text-mute hover:text-ink',
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-ok" />
        {people.length}
      </button>
      <div
        className={cn(
          'absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-line bg-ground py-2 shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0.8)] transition-[opacity,translate] duration-150 ease-out',
          open ? 'opacity-100' : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        <p className="px-4 pb-2 pt-1 text-[0.68rem] uppercase tracking-[0.18em] text-mute">
          En ligne
        </p>
        {people.length === 0 ? (
          <p className="px-4 py-2 text-sm text-mute">Personne pour l’instant.</p>
        ) : (
          <ul className="max-h-80 overflow-y-auto">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-1.5 text-sm text-ink">
                <span className="relative shrink-0">
                  {p.avatarId ? (
                    <Image
                      src={imageUrl(p.avatarId)}
                      alt=""
                      width={32}
                      height={32}
                      unoptimized
                      className="size-8 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
                    />
                  ) : (
                    <span className="grid size-8 place-items-center rounded-full bg-line/50 font-didone text-[0.85rem] uppercase text-accent">
                      {p.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-ground bg-ok" />
                </span>
                <span className="truncate">{p.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
