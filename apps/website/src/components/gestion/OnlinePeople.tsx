'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';

const EVERY_MS = 15_000;

type Person = { id: string; name: string; avatarId: string | null };

/**
 * Qui est sur la gestion en ce moment (ADR 0031) : un petit onglet collé au bord droit de l'écran
 * (point vert et nombre) ; au clic, la liste se déplie à côté (photo et nom). Relue toutes les
 * 15 s, seulement quand l'onglet du navigateur est visible.
 */
export function OnlinePeople() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let busy = false;
    const load = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch('/api/live/online', { cache: 'no-store' });
        if (response.ok) setPeople((await response.json()) as Person[]);
      } catch {
        // hors ligne : on réessaie au prochain tour
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(load, EVERY_MS);
    document.addEventListener('visibilitychange', load);
    // la page vient de se signaler en ligne : première lecture un peu après son arrivée
    const first = window.setTimeout(load, 1500);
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
        e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)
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
    // Onglet et liste forment un tiroir : fermé, seule l'onglet dépasse du bord droit ; ouvert, le
    // tout glisse vers la gauche.
    <div
      ref={root}
      className={cn(
        'fixed right-0 top-1/2 z-40 flex -translate-y-1/2 items-start',
        'transition-[translate] duration-300 ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none',
        open ? 'translate-x-0' : 'translate-x-64',
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="online-people"
        aria-label={`${people.length} en ligne`}
        className={cn(
          'flex h-10 shrink-0 items-center gap-2 rounded-l-xl border border-r-0 bg-raised pl-3 pr-2.5 font-console text-[0.8rem] tabular-nums transition-[border-color,color] duration-150',
          open ? 'border-white/25 text-ink' : 'border-white/10 text-mute hover:text-ink',
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-ok" />
        {people.length}
      </button>
      <div
        id="online-people"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'flex max-h-[min(32rem,calc(100dvh-2rem))] w-64 flex-col overflow-hidden rounded-bl-xl border border-r-0 border-line bg-raised',
          open && 'shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0.8)]',
        )}
      >
        <p className="flex items-center gap-2.5 px-4 pb-2 pt-3 text-[0.68rem] uppercase tracking-[0.18em] text-mute">
          En ligne · <span className="tabular-nums text-ink">{people.length}</span>
        </p>
        {people.length === 0 ? (
          <p className="px-4 pb-3 text-sm text-mute">Personne pour l’instant.</p>
        ) : (
          <ul className="overflow-y-auto pb-2">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2 text-sm text-ink">
                <span className="relative shrink-0">
                  {p.avatarId ? (
                    <Image
                      src={imageUrl(p.avatarId)}
                      alt=""
                      width={36}
                      height={36}
                      unoptimized
                      className="size-9 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/10"
                    />
                  ) : (
                    <span className="grid size-9 place-items-center rounded-full bg-line/50 font-didone text-[0.95rem] uppercase text-accent">
                      {p.name.slice(0, 1)}
                    </span>
                  )}
                  <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-raised bg-ok" />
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
