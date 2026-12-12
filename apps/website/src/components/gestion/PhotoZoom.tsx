'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Visionneuse de la gestion, montée une fois : un lien `a[data-zoom="groupe"]` ouvre sa photo en
 * grand sur la page au lieu d'un nouvel onglet. Flèches pour passer d'une photo du même groupe à
 * l'autre ; Échap, « Fermer » ou un clic à côté pour revenir. Ctrl/⌘-clic garde le nouvel onglet,
 * et sans JavaScript le lien ouvre simplement l'image.
 */
export function PhotoZoom() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-zoom]');
      if (!link) return;
      e.preventDefault();
      const group = [
        ...document.querySelectorAll<HTMLAnchorElement>(
          `a[data-zoom="${CSS.escape(link.dataset.zoom ?? '')}"]`,
        ),
      ];
      setPhotos(group.map((a) => a.href));
      setIndex(Math.max(0, group.indexOf(link)));
      setOpen(true);
      dialog.current?.showModal();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // la page ne défile pas derrière la photo
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  const close = useCallback(() => dialog.current?.close(), []);
  const step = useCallback(
    (d: number) => setIndex((i) => (photos.length ? (i + d + photos.length) % photos.length : i)),
    [photos.length],
  );
  const many = photos.length > 1;

  return (
    <dialog
      ref={dialog}
      aria-label="Photo en grand"
      onClose={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
      className="m-0 h-dvh max-h-none w-dvw max-w-none bg-transparent p-0 text-ink backdrop:bg-black/85 backdrop:backdrop-blur-md"
    >
      {open && photos[index] && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-5 py-4 md:px-8">
            <span className="font-console text-[0.8rem] tabular-nums text-mute">
              {many && `${index + 1} / ${photos.length}`}
            </span>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="h-11 px-3 text-[0.72rem] uppercase tracking-[0.2em] text-mute transition-[color] duration-150 hover:text-ink"
            >
              Fermer
            </button>
          </div>
          {/* un clic autour de la photo ferme la visionneuse */}
          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 md:px-20"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
            <img
              key={photos[index]}
              src={photos[index]}
              alt=""
              className="max-h-full max-w-full rounded-[0.5rem] object-contain shadow-[0_24px_80px_rgba(0,0,0,0.6)] outline outline-1 -outline-offset-1 outline-white/10"
            />
            {many &&
              ([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => step(d)}
                  aria-label={d > 0 ? 'Photo suivante' : 'Photo précédente'}
                  className={`absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/40 text-xl text-mute transition-[color,background-color] duration-150 hover:bg-black/60 hover:text-ink ${d > 0 ? 'right-2 md:right-6' : 'left-2 md:left-6'}`}
                >
                  {d > 0 ? '→' : '←'}
                </button>
              ))}
          </div>
        </div>
      )}
    </dialog>
  );
}
