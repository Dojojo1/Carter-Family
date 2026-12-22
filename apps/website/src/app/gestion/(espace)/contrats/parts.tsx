import type { ReactNode } from 'react';
import { formatDay } from '@/server/week';
import { cn } from '@/utils/cn';

// Morceaux communs aux fiches des onglets Garage, Drogue et Groupes.

export const STATUS_TONE = { ACTIVE: 'ok', DONE: 'neutral', CANCELLED: 'urgent' } as const;

export const isoDay = (at: Date | null | undefined) => (at ? at.toISOString().slice(0, 10) : '');

export const cardGridClass = 'grid gap-4 md:grid-cols-2 2xl:grid-cols-3';

export const cardClass = (extra: string) =>
  cn(
    'flex min-w-0 flex-col rounded-[0.625rem] bg-white/[0.03] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]',
    extra,
  );

/** Une info de la fiche : petit titre, puis la valeur. */
export function Fact({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt className="text-[0.68rem] uppercase tracking-[0.16em] text-mute">{label}</dt>
      <dd className="tabular-nums text-ink">{children}</dd>
    </div>
  );
}

export const period = (startsOn: Date, endsOn: Date | null) =>
  `Du ${formatDay(startsOn)}${endsOn ? ` au ${formatDay(endsOn)}` : ', sans fin fixée'}`;

/** Bas de fiche réservé à ceux qui gèrent : modifier ou corriger, et supprimer. */
export function CardFooter({ children }: { children: ReactNode }) {
  return (
    <div className="mt-auto flex flex-wrap items-start justify-between gap-2 border-t border-white/10 pt-2">
      {children}
    </div>
  );
}

export function Tally({ active, total }: { active: number; total: number }) {
  return (
    <span className="tabular-nums">
      {active} en cours · {total} au total
    </span>
  );
}

export function Notes({ children }: { children: string }) {
  return children ? (
    <p className="whitespace-pre-line text-pretty text-[0.9rem] leading-relaxed text-[#cfcac0]">
      {children}
    </p>
  ) : null;
}
