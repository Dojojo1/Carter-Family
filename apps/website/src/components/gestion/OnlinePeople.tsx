'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { Icon } from './Icon';

const EVERY_MS = 15_000;

type Person = { id: string; name: string };

/**
 * Qui est sur la gestion en ce moment (ADR 0031) : un bouton « N en ligne » qui déplie la liste.
 * Relu toutes les 15 s, seulement quand l'onglet est visible.
 */
export function OnlinePeople({ up = false, folded = false }: { up?: boolean; folded?: boolean }) {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
    // première lecture un peu après l'arrivée : la page vient de se signaler en ligne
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
  const label = `${people.length} en ligne`;

  return (
    <div ref={ref} className={cn('relative', up && 'w-full')}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={label}
        className={cn(
          'flex h-9 items-center gap-2.5 text-[0.72rem] uppercase tracking-[0.16em] text-mute transition-[color] duration-150 hover:text-ink',
          up && 'w-full',
          folded && 'max-lg:justify-center',
        )}
      >
        <span className="size-2 shrink-0 rounded-full bg-ok" />
        <span className={cn('tabular-nums', folded && 'max-lg:hidden')}>{label}</span>
        <Icon
          name="chevron"
          className={cn(
            'size-3.5 shrink-0 transition-transform duration-200',
            up && 'ml-auto',
            folded && 'max-lg:hidden',
            open !== up && 'rotate-180',
          )}
        />
      </button>
      <div
        className={cn(
          'absolute z-40 w-60 border border-line bg-ground py-2 shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0.8)] transition-[opacity,translate] duration-150 ease-out',
          up ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2',
          open ? 'opacity-100' : 'pointer-events-none -translate-y-1 opacity-0',
        )}
      >
        {people.length === 0 ? (
          <p className="px-4 py-2 text-sm text-mute">Personne pour l’instant.</p>
        ) : (
          <ul className="max-h-72 overflow-y-auto">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-2 text-sm text-ink">
                <span className="size-1.5 shrink-0 rounded-full bg-ok" />
                <span className="truncate">{p.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
