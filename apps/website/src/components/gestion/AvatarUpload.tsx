'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { uploadAvatar } from '@/app/gestion/member-actions';
import { ActionForm } from './ActionForm';
import { Field } from './bits';
import { fileInputClass } from './styles';

/**
 * Photo de profil et son formulaire : la photo choisie s'affiche aussitôt à la place de l'actuelle,
 * avant d'être enregistrée. Après l'envoi (formulaire vidé), la vraie photo reprend sa place.
 */
export function AvatarUpload({
  memberId,
  avatar,
  size,
}: {
  memberId: string;
  /** La photo actuelle, telle qu'affichée ailleurs. */
  avatar: ReactNode;
  size: number;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  // l'adresse temporaire de l'aperçu est libérée dès qu'elle ne sert plus
  useEffect(() => (preview ? () => URL.revokeObjectURL(preview) : undefined), [preview]);
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setPreview(null);
    form?.addEventListener('reset', clear);
    return () => form?.removeEventListener('reset', clear);
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-6">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element -- aperçu local, pas encore envoyé
        <img
          src={preview}
          alt="Aperçu de la nouvelle photo"
          className="shrink-0 rounded-full object-cover outline outline-2 outline-offset-2 outline-or/70"
          style={{ width: `${size / 16}rem`, height: `${size / 16}rem` }}
        />
      ) : (
        avatar
      )}
      <ActionForm
        action={uploadAvatar}
        submit="Changer la photo"
        success="Photo changée."
        variant="ghost"
        inline
        className="min-w-0 flex-1"
      >
        <input type="hidden" name="memberId" value={memberId} />
        <Field
          label={
            preview
              ? 'Aperçu à gauche : pas encore enregistrée'
              : 'Nouvelle photo (PNG, JPEG ou WebP, 10 Mo au plus)'
          }
        >
          <input
            ref={input}
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
            className={fileInputClass}
          />
        </Field>
      </ActionForm>
    </div>
  );
}
