/** Styles et libellés partagés par les pages serveur et les formulaires client. */
export const inputClass =
  'h-11 w-full border-0 border-b border-line bg-transparent px-0 font-gestion text-[1rem] normal-case tracking-normal text-ink outline-none transition-[border-color] duration-200 placeholder:text-mute/70 hover:border-mute focus:border-or focus-visible:outline-none disabled:opacity-50 [&>option]:bg-ground';
export const textareaClass = inputClass.replace('h-11', 'min-h-24 py-2.5');
/** Champ fichier : son bouton a l'allure d'un bouton fantôme, pas d'un pavé gris. */
export const fileInputClass =
  'min-w-0 text-[0.85rem] normal-case tracking-normal text-mute file:mr-4 file:h-10 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-line file:bg-white/5 file:px-5 file:font-gestion file:text-[0.7rem] file:uppercase file:tracking-[0.18em] file:text-ink file:transition-[border-color,background-color] file:duration-150 hover:file:border-mute hover:file:bg-white/10';
export const labelClass =
  'flex flex-col gap-1 text-[0.7rem] font-normal uppercase tracking-[0.18em] text-mute';

const button =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-[0.76rem] font-normal uppercase tracking-[0.2em] transition-[background-color,color,border-color,opacity,scale] duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50';
export const primaryButtonClass = `${button} g-btn-white hover:brightness-105`;
export const ghostButtonClass = `${button} g-btn-glass`;
export const dangerButtonClass =
  'inline-flex h-10 items-center gap-2 text-[0.72rem] uppercase tracking-[0.18em] text-mute transition-[color] duration-150 hover:text-danger';
/** Lien d'action souligné (« Tout voir », « Valider »…). */
/** Zone touchable agrandie (pseudo-élément), sans déplacer la mise en page : texte petit, doigt large. */
export const hitAreaClass =
  "relative after:absolute after:-inset-x-2 after:-inset-y-3 after:content-['']";

export const linkClass =
  hitAreaClass +
  ' text-[0.72rem] uppercase tracking-[0.18em] text-ink underline decoration-line underline-offset-[6px] transition-[text-decoration-color] duration-200 hover:decoration-or';

export const STATUS_LABELS = { ACTIVE: 'Actif', ABSENT: 'Absent', LEFT: 'Parti' } as const;
export const STATUS_DOT = {
  ACTIVE: 'bg-ok',
  ABSENT: 'bg-warn',
  LEFT: 'bg-mute/50',
} as const;

/** Colonnes d'une ligne d'arme, partagées avec l'en-tête du tableau. */
export const weaponColumns =
  'grid grid-cols-[8.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_6.5rem] items-center gap-x-4';
