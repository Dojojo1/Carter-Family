/** Styles et libellés partagés par les pages serveur et les formulaires client. */
export const inputClass =
  'h-11 w-full rounded-[10px] bg-noir/70 px-3.5 text-sm text-ivoire shadow-[inset_0_0_0_1px_rgba(231,224,210,0.1)] outline-none transition-[box-shadow] duration-150 placeholder:text-ivoire/30 focus:shadow-[inset_0_0_0_1px_rgba(184,154,86,0.7)]';
export const textareaClass = inputClass.replace('h-11', 'min-h-20 py-2.5');
export const labelClass = 'flex flex-col gap-2 text-xs tracking-[0.08em] text-ivoire/55';

const button =
  'inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-sm transition-[background-color,color,scale,opacity] duration-150 active:scale-[0.96] disabled:pointer-events-none disabled:opacity-50';
export const primaryButtonClass = `${button} bg-or font-medium text-noir hover:bg-[#c9ab68]`;
export const ghostButtonClass = `${button} text-ivoire/70 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.12)] hover:bg-ivoire/[0.04] hover:text-ivoire`;
export const dangerButtonClass = `${button} h-10 px-3 text-red-300/70 hover:bg-red-400/10 hover:text-red-300`;

export const STATUS_LABELS = { ACTIVE: 'Actif', ABSENT: 'Absent', LEFT: 'Parti' } as const;
export const STATUS_DOT = {
  ACTIVE: 'bg-emerald-400',
  ABSENT: 'bg-amber-300',
  LEFT: 'bg-ivoire/30',
} as const;
