'use client';

import { createContext, use, useOptimistic, type ReactNode } from 'react';
import { dangerButtonClass } from './styles';

type FormAction = (formData: FormData) => Promise<void>;

const RemoveContext = createContext<FormAction | null>(null);

/**
 * Ligne qui peut être supprimée : elle disparaît dès le clic, sans attendre le serveur. Si la
 * suppression échoue ou est refusée, elle réapparaît d'elle-même à la fin de la demande.
 */
export function Removable({
  as: Tag = 'li',
  action,
  className,
  children,
}: {
  as?: 'li' | 'tr' | 'div';
  /** Action serveur de suppression ; reçoit le champ `id` du bouton. */
  action: FormAction;
  className?: string;
  children: ReactNode;
}) {
  const [removed, setRemoved] = useOptimistic(false);
  const remove = async (formData: FormData) => {
    setRemoved(true);
    await action(formData);
  };
  return (
    <RemoveContext value={remove}>
      <Tag className={className} hidden={removed}>
        {children}
      </Tag>
    </RemoveContext>
  );
}

/** Bouton « Supprimer » de la ligne `Removable` qui l'entoure. */
export function RemoveButton({
  id,
  label = 'Supprimer',
  ariaLabel,
}: {
  id: string;
  label?: string;
  ariaLabel?: string;
}) {
  const remove = use(RemoveContext);
  if (!remove) throw new Error('RemoveButton must be placed inside Removable.');
  return (
    <form action={remove}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" aria-label={ariaLabel} className={dangerButtonClass}>
        {label}
      </button>
    </form>
  );
}
