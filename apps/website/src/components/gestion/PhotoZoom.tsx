'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/** Courbe et durée façon iOS : départ vif, arrivée très douce. */
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const OPEN_MS = 520;
const CLOSE_MS = 380;
/** Arrondi de la photo en grand (0.5rem), gardé pendant tout le zoom. */
const RADIUS = 8;

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Vignette visible d'un lien (null si elle est hors de l'écran ou cachée). */
function thumbRect(link: HTMLAnchorElement | undefined): DOMRect | null {
  const el = link?.querySelector('img') ?? link;
  const r = el?.getBoundingClientRect();
  if (!r || r.width === 0 || r.bottom < 0 || r.top > innerHeight) return null;
  return r;
}

/**
 * Images clés du zoom : la photo en grand part exactement de la vignette (même place, même
 * recadrage, grâce au masque `clip-path`) puis se déplie jusqu'à sa taille.
 */
function zoomFrames(img: HTMLImageElement, from: DOMRect): Keyframe[] {
  const to = img.getBoundingClientRect();
  const scale = Math.max(from.width / to.width, from.height / to.height);
  const dx = from.left + from.width / 2 - (to.left + to.width / 2);
  const dy = from.top + from.height / 2 - (to.top + to.height / 2);
  const ix = Math.max(0, (to.width - from.width / scale) / 2);
  const iy = Math.max(0, (to.height - from.height / scale) / 2);
  return [
    {
      transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
      clipPath: `inset(${iy}px ${ix}px round ${RADIUS / scale}px)`,
    },
    { transform: 'translate(0, 0) scale(1)', clipPath: `inset(0px 0px round ${RADIUS}px)` },
  ];
}

/**
 * Visionneuse de la gestion, montée une fois : un lien `a[data-zoom="groupe"]` ouvre sa photo en
 * grand sur la page au lieu d'un nouvel onglet, en la faisant grandir depuis sa vignette. Flèches
 * pour passer d'une photo du même groupe à l'autre ; Échap, « Fermer » ou un clic à côté pour
 * revenir (la photo retourne dans sa vignette). Ctrl/⌘-clic garde le nouvel onglet, et sans
 * JavaScript le lien ouvre simplement l'image.
 */
export function PhotoZoom() {
  const dialog = useRef<HTMLDialogElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [links, setLinks] = useState<HTMLAnchorElement[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  /** Vignette de départ : le zoom d'ouverture se joue au rendu suivant. */
  const origin = useRef<DOMRect | null>(null);
  const closing = useRef(false);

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
      origin.current = thumbRect(link);
      closing.current = false;
      setLinks(group);
      setIndex(Math.max(0, group.indexOf(link)));
      setOpen(true);
      dialog.current?.showModal();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // la page ne défile pas derrière la photo, et ne bouge pas quand sa barre de défilement disparaît
  useEffect(() => {
    if (!open) return;
    const { style } = document.documentElement;
    const { overflow, scrollbarGutter } = style;
    style.overflow = 'hidden';
    style.scrollbarGutter = 'stable';
    return () => {
      style.overflow = overflow;
      style.scrollbarGutter = scrollbarGutter;
    };
  }, [open]);

  // photo suivante (pas à l'ouverture, qui a son zoom) : un fondu court, sans zoom
  useLayoutEffect(() => {
    if (!open || origin.current) return;
    image.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, [index, open]);

  // ouverture : le fond s'assombrit pendant que la photo grandit depuis sa vignette
  useLayoutEffect(() => {
    const img = image.current;
    if (!open || !img || !origin.current) return;
    const from = origin.current;
    origin.current = null;
    const still = reducedMotion();
    // le fondu de la fermeture précédente reste appliqué au fond : on l'efface
    shade.current?.getAnimations().forEach((anim) => anim.cancel());
    shade.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: still ? 150 : OPEN_MS * 0.8,
      easing: 'ease-out',
    });
    for (const el of dialog.current?.querySelectorAll('[data-chrome]') ?? [])
      el.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 250,
        delay: still ? 0 : OPEN_MS * 0.5,
        fill: 'backwards',
      });
    img.style.opacity = '0';
    // la photo pleine taille doit être décodée pour connaître sa place finale
    void img
      .decode()
      .catch(() => undefined)
      .then(() => {
        img.style.opacity = '';
        if (still) img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
        else img.animate(zoomFrames(img, from), { duration: OPEN_MS, easing: EASE });
      });
  }, [open]);

  const close = useCallback(async () => {
    const box = dialog.current;
    const img = image.current;
    if (!box?.open || closing.current) return;
    closing.current = true;
    const to = thumbRect(links[index]);
    const still = reducedMotion();
    const done: Promise<unknown>[] = [];
    if (img) {
      const frames =
        to && !still
          ? zoomFrames(img, to).reverse()
          : [{ opacity: 1 }, { opacity: 0, transform: 'scale(0.96)' }];
      done.push(
        img.animate(frames, { duration: still ? 150 : CLOSE_MS, easing: EASE, fill: 'forwards' })
          .finished,
      );
    }
    for (const el of [shade.current, ...(box.querySelectorAll('[data-chrome]') ?? [])])
      if (el)
        done.push(
          el.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: still ? 150 : CLOSE_MS,
            easing: 'ease-in',
            fill: 'forwards',
          }).finished,
        );
    await Promise.all(done).catch(() => undefined);
    box.close();
  }, [links, index]);

  const step = useCallback(
    (d: number) => setIndex((i) => (links.length ? (i + d + links.length) % links.length : i)),
    [links.length],
  );

  const src = links[index]?.href;
  const many = links.length > 1;

  return (
    <dialog
      ref={dialog}
      aria-label="Photo en grand"
      onClose={() => setOpen(false)}
      onCancel={(e) => {
        e.preventDefault();
        void close();
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
      className="m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <div
        ref={shade}
        aria-hidden="true"
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
      />
      {open && src && (
        <div className="relative flex h-full flex-col">
          <div data-chrome className="flex items-center justify-between px-5 py-4 md:px-8">
            <span className="font-console text-[0.8rem] tabular-nums text-mute">
              {many && `${index + 1} / ${links.length}`}
            </span>
            <button
              type="button"
              onClick={() => void close()}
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
              if (e.target === e.currentTarget) void close();
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- image privée servie par l'API */}
            <img
              ref={image}
              key={src}
              src={src}
              alt=""
              className="max-h-full max-w-full rounded-[0.5rem] object-contain shadow-[0_24px_80px_rgba(0,0,0,0.6)] will-change-transform"
            />
            {many &&
              ([-1, 1] as const).map((d) => (
                <button
                  key={d}
                  data-chrome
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
