'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { FormState } from '@/app/gestion/actions';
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
  className?: string;
}) {
  const [state, onSubmit, pending] = useKeptForm(action);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && reset) form.current?.reset();
  }, [state, reset]);
  return (
    <form ref={form} onSubmit={onSubmit} className={cn('flex flex-col gap-4', className)}>
      {title && <h3 className="font-display text-xl text-ivoire/90">{title}</h3>}
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <Submit variant={variant} pending={pending}>
          {submit}
        </Submit>
        {state?.error && (
          <p
            role="alert"
            className="rounded-[10px] bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200"
          >
            {state.error}
          </p>
        )}
        {state?.ok && !state.error && (
          <p role="status" className="text-sm text-emerald-300/90">
            {success}
          </p>
        )}
      </div>
    </form>
  );
}
