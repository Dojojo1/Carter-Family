'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { uploadPhotos } from '@/app/gestion/photo-actions';
import { ActionForm } from './ActionForm';
import { ghostButtonClass } from './styles';

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp'];

/** Les images acceptées d'une liste de fichiers (collés, glissés ou choisis). */
const images = (list: Iterable<File> | null | undefined) =>
  [...(list ?? [])].filter((f) => ACCEPT.includes(f.type));

/**
 * Bouton « Ajouter des photos » et sa petite fenêtre : coller une image (Ctrl+V), la glisser ou
 * choisir des fichiers. Les photos choisies s'affichent en vignettes avant l'envoi ; `children`
 * ajoute des champs au formulaire (filtre de la galerie…).
 */
export function PhotoAddDialog({ max, children }: { max: number; children?: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  const add = (list: Iterable<File> | null | undefined) =>
    setFiles((current) => [...current, ...images(list)].slice(0, max));

  // le champ du formulaire porte toujours exactement les photos affichées
  useEffect(() => {
    if (!input.current) return;
    const all = new DataTransfer();
    files.forEach((f) => all.items.add(f));
    input.current.files = all.files;
  }, [files]);

  // Ctrl+V tant que la fenêtre est ouverte : une capture d'écran ou une image copiée
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const pasted = images(e.clipboardData?.files);
      if (pasted.length === 0) return;
      e.preventDefault();
      setFiles((current) => [...current, ...pasted].slice(0, max));
    };
    addEventListener('paste', onPaste);
    return () => removeEventListener('paste', onPaste);
  }, [open, max]);

  // envoi réussi (formulaire vidé) : on repart de zéro et la fenêtre se ferme
  useEffect(() => {
    const form = input.current?.form;
    const done = () => {
      setFiles([]);
      dialog.current?.close();
    };
    form?.addEventListener('reset', done);
    return () => form?.removeEventListener('reset', done);
  }, []);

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
        aria-labelledby="photo-add-title"
        onClose={() => setOpen(false)}
        className="m-auto w-[min(36rem,calc(100vw-2rem))] text-left normal-case tracking-normal rounded-[0.875rem] bg-ground/95 p-0 text-ink shadow-[inset_0_0_0_1px_var(--color-line),0_24px_80px_rgba(0,0,0,0.6)] backdrop:bg-black/60 backdrop:backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-4 px-6 pt-5">
          <h2 id="photo-add-title" className="font-didone text-[1.6rem] leading-tight">
            Ajouter des photos
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Fermer"
            className="grid size-10 place-items-center rounded-full text-mute transition-[color] duration-150 hover:text-ink"
          >
            ✕
          </button>
        </div>
        <ActionForm
          action={uploadPhotos}
          submit={files.length > 1 ? `Ajouter les ${files.length} photos` : 'Ajouter'}
          success="Photos ajoutées."
          className="px-6 pb-6 pt-4"
        >
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              add(e.dataTransfer.files);
            }}
            className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed px-5 py-8 text-center transition-[border-color,background-color] duration-150 ${
              dragging ? 'border-or bg-or/[0.06]' : 'border-line hover:border-mute'
            }`}
          >
            <span className="text-[1rem] text-ink">
              Colle une image (Ctrl+V), glisse-la ici ou clique pour choisir
            </span>
            <span className="text-[0.8rem] text-mute">
              PNG, JPEG ou WebP · {max} photos et 25 Mo au plus
            </span>
            <input
              ref={input}
              name="photos"
              type="file"
              accept={ACCEPT.join(',')}
              multiple
              required
              onChange={(e) => add(e.target.files)}
              className="sr-only"
            />
          </label>
          {files.length > 0 && (
            <ul className="grid grid-cols-4 gap-2">
              {previews.map((url, i) => (
                <li key={url} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element -- aperçu local, pas encore envoyé */}
                  <img
                    src={url}
                    alt=""
                    className="aspect-video w-full rounded-md object-cover outline outline-1 -outline-offset-1 outline-white/10"
                  />
                  <button
                    type="button"
                    onClick={() => setFiles((all) => all.filter((_, j) => j !== i))}
                    aria-label={`Retirer la photo ${i + 1}`}
                    className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-black/70 text-[0.7rem] text-ink transition-[background-color] duration-150 hover:bg-black"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          {children}
        </ActionForm>
      </dialog>
    </>
  );
}
