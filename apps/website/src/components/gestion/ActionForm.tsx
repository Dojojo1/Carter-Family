'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { FormState } from '@/app/gestion/form-state';
import { cn } from '@/utils/cn';
import { Submit, useKeptForm } from './forms';

/**
 * Formulaire générique : envoie l'action serveur, affiche l'erreur ou le succès,
 * se vide après un ajout réussi.
 */
export function ActionForm({
  action,
  children,
  submit,
  title,
  success = 'Enregistré.',
  reset = true,
  variant = 'primary',
  inline = false,
  className,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  children: ReactNode;
  submit: string;
  /** Sous-titre, quand plusieurs formulaires partagent une section. */
  title?: string;
  success?: string;
  reset?: boolean;
  variant?: 'primary' | 'ghost';
  /** Un seul champ : le bouton à sa droite (dessous sur téléphone), au lieu d'une ligne à lui. */
  inline?: boolean;
  className?: string;
}) {
  const [state, onSubmit, pending] = useKeptForm(action);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!state?.ok) return;
    if (reset) form.current?.reset();
    // Une fiche modifiée peut changer de place (autre catégorie, autre tri) : la garder à l'écran.
    else
      (form.current?.closest('li') ?? form.current)?.scrollIntoView({
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }, [state, reset]);
  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      className={cn('flex flex-col gap-6', inline && 'gap-4 sm:flex-row sm:items-end', className)}
    >
      {title && <h3 className="font-didone text-xl text-ink">{title}</h3>}
      {inline ? <div className="min-w-0 flex-1">{children}</div> : children}
      <div className="flex flex-wrap items-center gap-4">
        <Submit variant={variant} pending={pending}>
          {submit}
        </Submit>
        {state?.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state?.ok && !state.error && (
          <p role="status" className="text-sm text-ok">
            {success}
          </p>
        )}
      </div>
    </form>
  );
}
