import type { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/utils/cn';
import { PageClock } from './PageClock';
import { TraceSlot } from './CircuitTraces';
import { inputClass, labelClass } from './styles';

/** Petits éléments partagés par les onglets de la gestion. */

export function Stat({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  tone?: 'good' | 'bad' | undefined;
}) {
  return (
    <div className="min-w-0 border-line py-3 pr-4 even:border-l even:pl-5 [&:nth-child(n+3)]:border-t lg:border-l lg:pl-6 lg:first:border-l-0 lg:first:pl-0 lg:[&:nth-child(n+3)]:border-t-0">
      <p className="truncate text-[0.64rem] uppercase tracking-[0.2em] text-mute">{label}</p>
      <p
        className={cn(
          'mt-1.5 whitespace-nowrap font-didone text-[1.3rem] leading-none tracking-[-0.02em] lg:text-[1.5rem]',
          tone === 'good' ? 'text-ok' : tone === 'bad' ? 'g-alert text-danger' : 'g-metal',
        )}
      >
        {value}
      </p>
      {note && <p className="mt-1 truncate text-[0.76rem] text-mute">{note}</p>}
    </div>
  );
}

/** `clock` : premier cadre de l'onglet, la date et l'heure en haut à droite. */
export function StatGrid({ children, clock = false }: { children: ReactNode; clock?: boolean }) {
  return (
    <div className="g-glass relative rounded-[0.875rem] px-5 py-2 sm:px-7">
      {clock && (
        <div className="flex justify-end border-b border-white/10 pb-1 pt-2">
          <PageClock />
        </div>
      )}
      <StatRow>{children}</StatRow>
    </div>
  );
}

/** Rangée de chiffres sans cadre, pour la poser en tête d'un cadre existant. */
export function StatRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string | undefined;
}) {
  return <div className={cn('g-stats grid grid-cols-2 lg:grid-cols-4', className)}>{children}</div>;
}

const BADGE = {
  urgent: 'text-danger',
  ok: 'text-ok',
  high: 'text-warn',
  neutral: 'text-mute',
  gold: 'text-ink',
} as const;

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof BADGE;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap text-[0.68rem] uppercase tracking-[0.18em]',
        BADGE[tone],
      )}
    >
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[62ch] text-pretty py-2 text-[0.95rem] italic leading-relaxed text-mute">
      {children}
    </p>
  );
}

export function Help({ children }: { children: ReactNode }) {
  return (
    <p className="mb-6 max-w-[68ch] text-pretty text-[0.95rem] leading-relaxed text-mute">
      {children}
    </p>
  );
}

export function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn(labelClass, className)}>
      {label}
      {children}
    </label>
  );
}

type Option = { value: string; label: string };

export function Select({
  name,
  options,
  defaultValue,
  placeholder,
  required,
  className,
}: {
  name: string;
  options: Option[];
  defaultValue?: string | undefined;
  placeholder?: string;
  required?: boolean;
  className?: string;
}) {
  return (
    <select
      name={name}
      defaultValue={defaultValue ?? ''}
      required={required}
      className={cn(inputClass, className)}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export const options = (labels: Record<string, string>): Option[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** Tableau de données lisible : en-têtes discrets, lignes séparées, défilement horizontal sur mobile. */
export function Table({
  head,
  children,
  minWidth = 640,
  dense = false,
  scrollClass,
}: {
  head: ReactNode[];
  children: ReactNode;
  minWidth?: number;
  /** Version resserrée (accueil). */
  dense?: boolean;
  /** Hauteur maximale : le tableau défile dans son cadre, en-tête figé. */
  scrollClass?: string;
}) {
  const pad = dense
    ? 'text-[0.85rem] [&_td]:py-2.5 [&_th[scope=row]]:py-2.5'
    : 'text-[0.95rem] [&_td]:py-4 [&_th[scope=row]]:py-4';
  return (
    <div
      className={cn(
        '-mx-2 overflow-x-auto px-2',
        scrollClass && cn('overflow-y-auto', scrollClass),
      )}
    >
      <table
        style={{ minWidth }}
        className={cn(
          'g-table w-full border-separate border-spacing-0 tabular-nums [&_td]:border-b [&_td]:border-line [&_td]:pr-5 [&_th[scope=row]]:border-b [&_th[scope=row]]:border-line [&_th[scope=row]]:pr-5 [&_th[scope=row]]:font-normal',
          pad,
        )}
      >
        <thead>
          <tr className="text-left text-[0.68rem] uppercase tracking-[0.18em] text-mute">
            {head.map((h, i) => (
              <th
                key={i}
                className={cn(
                  'border-b border-line pb-3 pr-5 font-normal',
                  scrollClass && 'sticky top-0 z-[1] bg-[rgb(14_13_15/0.84)] pt-1 backdrop-blur-md',
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Bloc repliable natif pour les formulaires de modification (pas de JavaScript). */
/**
 * Panneau en verre qui se déplie (ajouter un membre, un contrat, gérer les coffres…) : fermé par
 * défaut pour que la liste passe en premier.
 */
export function FoldPanel({
  summary,
  className,
  children,
}: {
  summary: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <details className={cn('group g-glass g-traced relative rounded-[0.875rem]', className)}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-[0.875rem] px-5 text-[0.98rem] transition-[background-color] duration-150 hover:bg-or/[0.07] [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="size-4 shrink-0 fill-none stroke-current stroke-2 text-mute transition-[rotate] duration-200 group-open:rotate-90"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
        {summary}
      </summary>
      <div className="border-t border-white/10 p-5">{children}</div>
      <TraceSlot />
    </details>
  );
}

export function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group">
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 text-[0.7rem] uppercase tracking-[0.18em] text-mute underline decoration-line underline-offset-[6px] transition-[color,text-decoration-color] duration-150 hover:text-ink hover:decoration-ink [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      <div className="border-l border-line py-4 pl-5">{children}</div>
    </details>
  );
}

/**
 * Sous-onglets d'une page (liens `?vue=`), pour ne pas tout empiler sur un seul écran.
 * Le premier élément est la vue par défaut.
 */
export function SubNav({
  base,
  current,
  items,
  hash = '',
  clock = false,
}: {
  base: string;
  /** Ancre ajoutée aux liens (`#liste`), pour rester sur la liste quand elle est bas de page. */
  hash?: string;
  current: string;
  /** `alert` : le nombre s'affiche en rouge (il signale un problème). */
  items: { key: string; label: string; count?: number | undefined; alert?: boolean }[];
  /** Premier bloc de l'onglet : la date et l'heure à droite des onglets. */
  clock?: boolean;
}) {
  return (
    <nav
      aria-label="Sections de la page"
      className="g-still -mt-4 flex flex-wrap-reverse items-center gap-x-6 border-b border-line"
    >
      {/* les onglets gardent leur largeur ; s'ils ne laissent pas la place à l'heure, elle passe
          au-dessus (wrap-reverse) au lieu de couper le dernier onglet */}
      <ul className="-mb-px flex max-w-full flex-[1_0_auto] gap-8 overflow-x-auto [scrollbar-width:none]">
        {items.map((item, i) => {
          const active = item.key === current;
          return (
            <li key={item.key} className="shrink-0">
              <Link
                href={`${i === 0 ? base : `${base}?vue=${item.key}`}${hash}`}
                scroll={Boolean(hash)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-12 items-center gap-2 border-b font-didone text-[1.25rem] transition-[color,border-color] duration-200',
                  active ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-ink',
                )}
              >
                {item.label}
                {item.count !== undefined && (
                  <span
                    className={cn(
                      'font-gestion text-[0.72rem] tabular-nums',
                      item.alert
                        ? 'grid h-[1.125rem] min-w-[1.125rem] place-items-center bg-danger px-1 text-ground'
                        : 'text-mute',
                    )}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {clock && <PageClock className="ml-auto max-sm:hidden" />}
    </nav>
  );
}
