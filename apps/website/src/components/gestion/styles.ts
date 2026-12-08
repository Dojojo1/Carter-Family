/** Styles et libellés partagés par les pages serveur et les formulaires client. */
export const inputClass =
  'w-full border border-ivoire/15 bg-noir px-3 py-2 text-sm text-ivoire outline-none transition-colors focus:border-or';
export const labelClass =
  'flex flex-col gap-1.5 text-xs uppercase tracking-[0.15em] text-ivoire/55';

export const STATUS_LABELS = { ACTIVE: 'Actif', ABSENT: 'Absent', LEFT: 'Parti' } as const;
