import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';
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
    <div className="rounded-xl bg-noir/40 p-4 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.06)]">
      <p className="font-display text-[1.05rem] text-ivoire/70">{label}</p>
      <p
        className={cn(
          'mt-1 font-display text-3xl tabular-nums [font-variant-numeric:lining-nums_tabular-nums]',
          tone === 'good' ? 'text-emerald-300' : tone === 'bad' ? 'text-red-300' : 'text-ivoire',
        )}
      >
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-ivoire/45">{note}</p>}
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

const BADGE = {
  urgent: 'bg-red-400/12 text-red-300',
  ok: 'bg-emerald-400/10 text-emerald-300',
  high: 'bg-amber-300/10 text-amber-200',
  neutral: 'bg-ivoire/[0.06] text-ivoire/60',
  gold: 'bg-or/12 text-or',
} as const;

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof BADGE;
  children: ReactNode;
}) {
  return (
    <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs', BADGE[tone])}>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[62ch] text-pretty text-sm leading-relaxed text-ivoire/50">{children}</p>
  );
}

export function Help({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 max-w-[68ch] text-pretty text-sm leading-relaxed text-ivoire/55">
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
}: {
  head: ReactNode[];
  children: ReactNode;
  minWidth?: number;
}) {
  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table
        style={{ minWidth }}
        className="w-full border-separate border-spacing-0 text-sm [&_td]:border-t [&_td]:border-ivoire/[0.06] [&_td]:py-2.5 [&_td]:pr-4 [&_th[scope=row]]:border-t [&_th[scope=row]]:border-ivoire/[0.06] [&_th[scope=row]]:py-2.5 [&_th[scope=row]]:pr-4"
      >
        <thead>
          <tr className="text-left text-xs text-ivoire/45">
            {head.map((h, i) => (
              <th key={i} className="pb-3 pr-4 font-normal">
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
export function Disclosure({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group rounded-[10px] [&[open]]:bg-noir/30">
      <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-[10px] px-3 text-xs text-or transition-[background-color] duration-150 hover:bg-or/10 [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      <div className="p-3 pt-1">{children}</div>
    </details>
  );
}
