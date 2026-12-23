'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';

const EVERY_MS = 15_000;
/** Hauteur de l'onglet (size-6) et sa place quand la page n'a pas d'horloge. */
const TAB_PX = 24;
const FALLBACK_TOP_PX = 16;

/** Le haut de l'onglet pour qu'il soit centré sur l'horloge de la page (Accueil ou autres). */
function topAtClock() {
  const clock = document.querySelector('[data-console-clock]');
  const box = clock?.getBoundingClientRect();
  if (!box || box.height === 0) return FALLBACK_TOP_PX;
  return Math.round(box.top + window.scrollY + box.height / 2 - TAB_PX / 2);
}

type Person = { id: string; name: string; avatarId: string | null };

/**
 * Qui est sur la gestion en ce moment (ADR 0031) : un petit onglet collé au bord droit de l'écran
 * (point vert), à la hauteur de l'horloge de la page ; au clic, la liste se déplie à côté (photo et
 * nom). Relue toutes les 15 s, seulement quand l'onglet du navigateur est visible.
 */
export function OnlinePeople() {
  const [people, setPeople] = useState<Person[] | null>(null);
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(FALLBACK_TOP_PX);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // l'horloge arrive avec la page (parfois après son chargement) : on se recale à chaque
    // changement du contenu, une fois par image au plus
    let frame = 0;
    const place = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => setTop(topAtClock()));
    };
    place();
    const watcher = new MutationObserver(place);
    watcher.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', place);
    return () => {
      window.cancelAnimationFrame(frame);
      watcher.disconnect();
      window.removeEventListener('resize', place);
    };
  }, []);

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
    // Onglet et liste forment un tiroir : fermé, seul l'onglet dépasse du bord droit ; ouvert, le
    // tout glisse vers la gauche.
    <div
      ref={root}
      style={{ top }}
      className={cn(
        'fixed right-0 z-40 flex items-start',
        'transition-[translate] duration-500 ease-[cubic-bezier(0.45,0,0.2,1)] will-change-transform motion-reduce:transition-none',
        open ? 'translate-x-0' : 'translate-x-[calc(16rem-1px)]',
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="online-people"
        aria-label={`${people.length} en ligne`}
        className={cn(
          'relative z-10 -mr-px grid size-6 shrink-0 place-items-center rounded-l-md border border-r-0 bg-raised transition-[border-color] duration-150',
          open ? 'border-line' : 'border-white/10 hover:border-white/25',
        )}
      >
        <span className="size-1.5 rounded-full bg-ok" />
      </button>
      <div
        id="online-people"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          'flex max-h-[min(32rem,calc(100dvh-2rem))] w-64 flex-col overflow-hidden rounded-bl-xl border border-r-0 border-line bg-raised transition-[box-shadow] duration-500 motion-reduce:transition-none',
          open
            ? 'shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0.8)]'
            : 'shadow-[0_1.5rem_3rem_-0.75rem_rgba(0,0,0,0)]',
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
