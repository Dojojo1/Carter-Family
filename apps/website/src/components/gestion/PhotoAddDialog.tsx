'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { uploadPhotos } from '@/app/gestion/photo-actions';
import { cn } from '@/utils/cn';
import { ghostButtonClass, primaryButtonClass } from './styles';

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];

/** Les images acceptées d'une liste de fichiers (collés, glissés ou choisis). */
const images = (list: Iterable<File> | null | undefined) =>
  [...(list ?? [])].filter((f) => ACCEPT.includes(f.type));

/** Tous les fichiers d'un collage : plusieurs fichiers copiés d'un coup dans l'Explorateur, ou une capture. */
function pastedFiles(data: DataTransfer | null) {
  if (!data) return [];
  const fromItems = [...data.items]
    .filter((item) => item.kind === 'file')
    .flatMap((item) => item.getAsFile() ?? []);
  return images(fromItems.length >= data.files.length ? fromItems : data.files);
}

/**
 * Bouton « Ajouter des photos » et sa petite fenêtre : coller des images (Ctrl+V, plusieurs d'un
 * coup), les glisser ou les choisir, les voir en vignettes, puis tout envoyer. Les photos partent
 * une par une (une capture 4K pèse souvent plus de 10 Mo, au-delà de ce qu'un seul envoi accepte),
 * avec l'avancement affiché ; `children` ajoute des champs (filtre de la galerie…).
 */
export function PhotoAddDialog({
  max,
  maxMb,
  children,
}: {
  max: number;
  maxMb: number;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const sending = sent !== null;

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  /** Ajoute des photos à la fournée, sans dépasser le nombre ni le poids permis. */
  const add = (list: File[]) => {
    const fit = list.filter((f) => f.size <= maxMb * 1024 * 1024);
    const heavy = list.length - fit.length;
    const next = [...files, ...fit];
    const extra = next.length - max;
    setFiles(next.slice(0, max));
    setNotice(
      [
        heavy > 0 && `${heavy} photo(s) de plus de ${maxMb} Mo laissée(s) de côté.`,
        extra > 0 && `${max} photos au plus par fournée : ${extra} en trop.`,
      ]
        .filter(Boolean)
        .join(' '),
    );
  };

  // Ctrl+V tant que la fenêtre est ouverte (et qu'on n'envoie pas)
  useEffect(() => {
    if (!open || sending) return;
    const onPaste = (e: ClipboardEvent) => {
      const pasted = pastedFiles(e.clipboardData);
      if (pasted.length === 0) return;
      e.preventDefault();
      add(pasted);
    };
    addEventListener('paste', onPaste);
    return () => removeEventListener('paste', onPaste);
  });

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (files.length === 0 || sending) return;
    const extra = new FormData(event.currentTarget);
    setNotice('');
    for (const [i, file] of files.entries()) {
      setSent(i);
      const one = new FormData();
      extra.forEach((value, key) => one.append(key, value));
      one.append('photos', file);
      const result = await uploadPhotos(undefined, one).catch(() => ({
        error: 'Envoi interrompu (connexion ?).',
      }));
      if (result && 'error' in result && result.error) {
        // celles déjà parties sont dans la banque : on garde le reste pour réessayer
        setFiles((all) => all.slice(i));
        setNotice(`${result.error} ${i} envoyée${i > 1 ? 's' : ''}, réessaie pour les autres.`);
        setSent(null);
        return;
      }
    }
    setSent(null);
    setFiles([]);
    dialog.current?.close();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
        className={ghostButtonClass}
      >
        Ajouter des photos
      </button>
      <dialog
        ref={dialog}
        data-own-paste
        aria-labelledby="photo-add-title"
        onClose={() => setOpen(false)}
        onCancel={(e) => sending && e.preventDefault()}
        className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-[0.875rem] bg-ground/95 p-0 text-left normal-case tracking-normal text-ink shadow-[inset_0_0_0_1px_var(--color-line),0_24px_80px_rgba(0,0,0,0.6)] backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-4 px-6 pt-5">
          <h2 id="photo-add-title" className="font-didone text-[1.6rem] leading-tight">
            Ajouter des photos
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            disabled={sending}
            aria-label="Fermer"
            className="grid size-10 place-items-center rounded-full text-mute transition-[color] duration-150 hover:text-ink disabled:opacity-40"
          >
            ✕
          </button>
        </div>
        <form onSubmit={send} className="flex flex-col gap-5 px-6 pb-6 pt-4">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!sending) add(images(e.dataTransfer.files));
            }}
            className={cn(
              'flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-5 py-7 text-center transition-[border-color,background-color] duration-150',
              dragging ? 'border-or bg-or/[0.06]' : 'border-line hover:border-mute',
              sending && 'pointer-events-none opacity-50',
            )}
          >
            <span className="text-[1rem] text-ink">
              Colle tes images (Ctrl+V, plusieurs d’un coup), glisse-les ici ou clique pour choisir
            </span>
            <span className="text-[0.8rem] text-mute">
              PNG, JPEG ou WebP · {max} photos par fournée, {maxMb} Mo chacune au plus
            </span>
            <input
              type="file"
              accept={ACCEPT.join(',')}
              multiple
              disabled={sending}
              onChange={(e) => {
                add(images(e.target.files));
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>

          {files.length > 0 && (
            <ul className="grid max-h-[40vh] grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-5">
              {previews.map((url, i) => (
                <li key={url} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local, pas encore envoyé */}
                  <img
                    src={url}
                    alt=""
                    className={cn(
                      'aspect-video w-full rounded-md object-cover outline outline-1 -outline-offset-1 outline-white/10 transition-[opacity] duration-200',
                      sending && i < (sent ?? 0) && 'opacity-30',
                    )}
                  />
                  {!sending && (
                    <button
                      type="button"
                      onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}
                      aria-label={`Retirer la photo ${i + 1}`}
                      className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/70 text-[0.7rem] text-ink transition-[background-color] duration-150 hover:bg-black"
                    >
                      ✕
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {children}

          {sending && (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={files.length}
              aria-valuenow={sent}
              className="h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div
                className="h-full bg-or transition-[width] duration-300"
                style={{ width: `${((sent ?? 0) / files.length) * 100}%` }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={files.length === 0 || sending}
              aria-busy={sending}
              className={cn(primaryButtonClass, 'disabled:opacity-50')}
            >
              {sending
                ? `Envoi ${(sent ?? 0) + 1} / ${files.length}…`
                : files.length > 1
                  ? `Ajouter les ${files.length} photos`
                  : 'Ajouter'}
            </button>
            {notice && (
              <p role="status" className="text-sm text-mute">
                {notice}
              </p>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
