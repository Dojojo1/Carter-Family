'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { inputClass } from '@/components/gestion/styles';
import { cn } from '@/utils/cn';

/**
 * Date (et heure) en français, aux couleurs de la gestion, à la place du calendrier du navigateur
 * (anglais, AM/PM, impossible à habiller). La valeur envoyée garde le format des champs natifs :
 * `AAAA-MM-JJ` ou `AAAA-MM-JJTHH:MM`, heure de Paris.
 */

type Parts = { y: number; m: number; d: number; h: number; min: number };

const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const pad = (n: number) => String(n).padStart(2, '0');

function parse(value: string): Parts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(value);
  if (!match) return null;
  const [, y, m, d, h = '0', min = '0'] = match;
  return { y: Number(y), m: Number(m) - 1, d: Number(d), h: Number(h), min: Number(min) };
}

function serialize(p: Parts, withTime: boolean) {
  const day = `${p.y}-${pad(p.m + 1)}-${pad(p.d)}`;
  return withTime ? `${day}T${pad(p.h)}:${pad(p.min)}` : day;
}

/** Maintenant, à l'heure de Paris. */
function parisNow(): Parts {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const get = (type: string) =>
    Number(f.formatToParts(new Date()).find((x) => x.type === type)?.value);
  return { y: get('year'), m: get('month') - 1, d: get('day'), h: get('hour'), min: get('minute') };
}

const LABEL = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const DAY_LABEL = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', dateStyle: 'full' });

function display(p: Parts, withTime: boolean) {
  const day = LABEL.format(Date.UTC(p.y, p.m, p.d));
  return withTime ? `${day} · ${pad(p.h)}:${pad(p.min)}` : day;
}

/** Les 6 semaines affichées pour un mois, lundi en premier. */
function monthGrid(y: number, m: number) {
  const first = new Date(Date.UTC(y, m, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(Date.UTC(y, m, 1 - offset + i));
    return { y: date.getUTCFullYear(), m: date.getUTCMonth(), d: date.getUTCDate() };
  });
}

export function DateTimeField({
  name,
  defaultValue = '',
  withTime = true,
  required = false,
}: {
  name: string;
  defaultValue?: string;
  withTime?: boolean;
  required?: boolean;
}) {
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  // Décalage du panneau pour qu'il reste dans l'écran (champ au bord droit, téléphone).
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const parts = parse(value);
  const [view, setView] = useState(() => {
    const start = parts ?? parisNow();
    return { y: start.y, m: start.m };
  });
  const root = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const hourList = useRef<HTMLDivElement>(null);
  const minuteList = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Valeur initiale reprise quand le formulaire est vidé après un envoi réussi.
  useEffect(() => {
    const form = hidden.current?.form;
    if (!form) return;
    const reset = () => setValue(defaultValue);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [defaultValue]);

  // Fermeture au clic dehors ou avec Échap (le focus revient au champ).
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      root.current?.querySelector<HTMLButtonElement>('[data-trigger]')?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  // Panneau dans la couche du dessus (popover) : aucun cadre ne le recouvre ni ne le coupe. Placé
  // sous le champ (au-dessus s'il manque de place), gardé dans l'écran, suivi au défilement.
  useLayoutEffect(() => {
    const box = panel.current;
    const trigger = root.current?.querySelector('[data-trigger]');
    if (!open || !box || !trigger) return;
    if (!box.matches(':popover-open')) box.showPopover();
    const follow = () => {
      const field = trigger.getBoundingClientRect();
      const margin = 16;
      const gap = 8;
      const below = field.bottom + gap;
      const top =
        below + box.offsetHeight > window.innerHeight - margin &&
        field.top - gap - box.offsetHeight >= margin
          ? field.top - gap - box.offsetHeight
          : below;
      const left = Math.max(
        margin,
        Math.min(field.left, window.innerWidth - margin - box.offsetWidth),
      );
      setPlace({ left, top });
    };
    follow();
    addEventListener('scroll', follow, { capture: true, passive: true });
    addEventListener('resize', follow);
    return () => {
      removeEventListener('scroll', follow, { capture: true });
      removeEventListener('resize', follow);
    };
  }, [open]);

  // À l'ouverture : heure et minutes choisies amenées au milieu de leur colonne.
  useLayoutEffect(() => {
    if (!open) return;
    for (const list of [hourList.current, minuteList.current]) {
      const chosen = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!list || !chosen) continue;
      const offset = chosen.getBoundingClientRect().top - list.getBoundingClientRect().top;
      list.scrollTop += offset - list.clientHeight / 2 + chosen.clientHeight / 2;
    }
  }, [open]);

  const now = parisNow();
  const current = parts ?? { ...now, min: now.min - (now.min % 5) };
  const minutes = Array.from({ length: 12 }, (_, i) => i * 5);
  if (parts && !minutes.includes(parts.min)) minutes.push(parts.min);
  minutes.sort((a, b) => a - b);

  const choose = (next: Partial<Parts>) => setValue(serialize({ ...current, ...next }, withTime));
  const shiftMonth = (delta: number) =>
    setView(({ y, m }) => ({ y: y + Math.floor((m + delta) / 12), m: (m + delta + 12) % 12 }));
  const toggle = () => {
    if (!open) {
      setView({ y: current.y, m: current.m });
      setPlace(null);
    }
    setOpen(!open);
  };

  const cell =
    'grid place-items-center rounded-full text-[0.85rem] tabular-nums transition-[background-color,color,box-shadow] duration-150';
  const pill =
    'h-8 w-full shrink-0 rounded-full text-[0.85rem] tabular-nums transition-[background-color,color] duration-150';

  return (
    <div ref={root} className="relative">
      <input ref={hidden} type="hidden" name={name} value={value} />
      <button
        type="button"
        data-trigger
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className={cn(
          inputClass,
          'flex items-center justify-between gap-3 text-left',
          open && 'border-or',
        )}
      >
        <span className={cn('truncate first-letter:uppercase', !parts && 'text-mute/70')}>
          {parts ? display(parts, withTime) : 'Choisir une date'}
        </span>
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="size-4 shrink-0 fill-none stroke-current stroke-[1.5] text-mute"
        >
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
      </button>

      {open && (
        <div
          ref={panel}
          id={panelId}
          popover="manual"
          style={place ? { left: place.left, top: place.top } : { visibility: 'hidden' }}
          role="dialog"
          aria-label={withTime ? 'Choisir la date et l’heure' : 'Choisir la date'}
          // Dans un <label>, un clic à côté des boutons rouvrirait/fermerait le champ.
          onClick={(event) => event.preventDefault()}
          className={cn(
            'fixed inset-auto m-0 flex w-[19.125rem] flex-wrap gap-4 rounded-[0.875rem] border border-white/10 bg-[#0b0b0e]/95 p-4 normal-case tracking-normal text-ink shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8),0_0_0_1px_rgba(216,180,106,0.08)] backdrop-blur-xl',
            withTime && 'sm:w-[27.625rem]',
          )}
        >
          <div className="w-[17rem]">
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mois précédent"
                className="grid size-9 place-items-center rounded-full text-mute transition-[background-color,color] duration-150 hover:bg-white/[0.06] hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-4 fill-none stroke-current stroke-2"
                >
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </button>
              <p className="font-didone text-[1.15rem] first-letter:uppercase" aria-live="polite">
                {MONTHS[view.m]} {view.y}
              </p>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Mois suivant"
                className="grid size-9 place-items-center rounded-full text-mute transition-[background-color,color] duration-150 hover:bg-white/[0.06] hover:text-ink"
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-4 fill-none stroke-current stroke-2"
                >
                  <path d="M9 6l6 6-6 6" />
                </svg>
              </button>
            </div>
            <div className="grid grid-cols-7 gap-y-1">
              {WEEKDAYS.map((day, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="pb-1 text-center text-[0.65rem] uppercase tracking-[0.18em] text-mute"
                >
                  {day}
                </span>
              ))}
              {monthGrid(view.y, view.m).map((day) => {
                const selected =
                  parts && day.y === parts.y && day.m === parts.m && day.d === parts.d;
                const today = day.y === now.y && day.m === now.m && day.d === now.d;
                const outside = day.m !== view.m;
                return (
                  <button
                    key={`${day.y}-${day.m}-${day.d}`}
                    type="button"
                    aria-pressed={!!selected}
                    aria-label={DAY_LABEL.format(Date.UTC(day.y, day.m, day.d))}
                    onClick={() => {
                      choose(day);
                      if (outside) setView({ y: day.y, m: day.m });
                      if (!withTime) setOpen(false);
                    }}
                    className={cn(
                      cell,
                      'mx-auto size-9',
                      selected
                        ? 'bg-or font-medium text-ground'
                        : 'hover:bg-white/[0.08] hover:text-ink',
                      !selected &&
                        today &&
                        'text-or shadow-[inset_0_0_0_1px_rgba(216,180,106,0.55)]',
                      !selected && !today && (outside ? 'text-mute/40' : 'text-ink/90'),
                    )}
                  >
                    {day.d}
                  </button>
                );
              })}
            </div>
          </div>

          {withTime && (
            <div className="flex w-full flex-col border-t border-white/10 pt-3 sm:w-[7.5rem] sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
              <p className="mb-2 flex items-center justify-center sm:mb-3 sm:h-9 text-[0.65rem] uppercase tracking-[0.18em] text-mute">
                Heure
              </p>
              <div className="flex h-40 gap-2 sm:h-[16.5rem]">
                {[
                  { ref: hourList, items: HOURS, pick: current.h, key: 'h' as const, label: 'h' },
                  {
                    ref: minuteList,
                    items: minutes,
                    pick: current.min,
                    key: 'min' as const,
                    label: 'min',
                  },
                ].map((column) => (
                  <div
                    key={column.key}
                    ref={column.ref}
                    className="flex flex-1 flex-col gap-1 overflow-y-auto overscroll-contain pr-0.5 [scrollbar-width:none]"
                  >
                    {column.items.map((n) => {
                      const selected = !!parts && column.pick === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          aria-pressed={selected}
                          aria-label={`${n} ${column.label === 'h' ? 'heures' : 'minutes'}`}
                          onClick={() => choose({ [column.key]: n })}
                          className={cn(
                            pill,
                            selected
                              ? 'bg-or font-medium text-ground'
                              : 'text-ink/85 hover:bg-white/[0.08] hover:text-ink',
                          )}
                        >
                          {pad(n)}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex w-full items-center justify-between border-t border-white/10 pt-3 text-[0.72rem] uppercase tracking-[0.18em]">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setValue(serialize(now, withTime));
                  setView({ y: now.y, m: now.m });
                }}
                className="text-mute transition-[color] duration-150 hover:text-or"
              >
                {withTime ? 'Maintenant' : 'Aujourd’hui'}
              </button>
              {!required && value && (
                <button
                  type="button"
                  onClick={() => setValue('')}
                  className="text-mute transition-[color] duration-150 hover:text-danger"
                >
                  Effacer
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                if (!parts) choose({});
                setOpen(false);
                root.current?.querySelector<HTMLButtonElement>('[data-trigger]')?.focus();
              }}
              className="rounded-full bg-white/[0.06] px-4 py-2 text-ink transition-[background-color] duration-150 hover:bg-or/20"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
