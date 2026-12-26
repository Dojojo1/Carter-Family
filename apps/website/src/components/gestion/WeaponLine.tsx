'use client';

import { startTransition, useActionState, useState, type FormEvent } from 'react';
import type { FormState } from '@/app/gestion/form-state';
import { deleteWeapon, saveWeapon } from '@/app/gestion/weapon-actions';
import { cn } from '@/utils/cn';
import { Icon } from './Icon';
import { inputClass, weaponColumns } from './styles';

type Option = { value: string; label: string };

/** Champ discret : se lit comme du texte, se souligne au survol et à la saisie. */
const cellInput = cn(
  inputClass,
  'h-10 border-transparent text-[0.92rem] hover:border-line focus:border-ink',
);
/** Menu déroulant sans flèche : la ligne reste légère, le survol montre qu'il se change. */
const cellSelect = cn(cellInput, 'g-cell-select cursor-pointer appearance-none');

/** Une arme sur une ligne, modifiable sur place : rien à déplier. */
export function WeaponLine({
  weapon,
  places,
  members,
  moved = null,
}: {
  weapon: {
    id: string;
    itemId: string;
    serial: string | null;
    warehouseId: string | null;
    holderId: string | null;
    /** Nom lu dans le registre, quand la personne n'a pas de fiche membre. */
    holderName: string | null;
    ownerId: string | null;
    note: string;
  };
  places: Option[];
  members: Option[];
  /** Sous le lieu : date de sortie ou « Pas dans le registre ». */
  moved?: string | null;
}) {
  const initialPlace = weapon.warehouseId ? `w:${weapon.warehouseId}` : 'out';
  const [place, setPlace] = useState(initialPlace);
  const [dirty, setDirty] = useState(false);
  const [state, run, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await saveWeapon(prev, formData);
    if (result?.ok) setDirty(false);
    return result;
  }, undefined);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => run(formData));
  };
  const onDelete = () => {
    if (!window.confirm(`Supprimer l’arme ${weapon.serial ?? 'sans numéro'} ?`)) return;
    const formData = new FormData();
    formData.set('id', weapon.id);
    startTransition(() => deleteWeapon(formData));
  };

  return (
    <form
      onSubmit={onSubmit}
      onChange={() => setDirty(true)}
      className={cn(
        'border-b border-line px-3 transition-[background-color] duration-150 hover:bg-or/[0.07]',
        dirty && 'bg-or/[0.1]',
      )}
    >
      <input type="hidden" name="id" value={weapon.id} />
      <input type="hidden" name="itemId" value={weapon.itemId} />
      <div className={weaponColumns}>
        <input
          name="serial"
          aria-label="Numéro de série"
          maxLength={24}
          defaultValue={weapon.serial ?? ''}
          placeholder="à renseigner"
          className={cn(cellInput, 'font-mono uppercase')}
        />
        <div className="min-w-0">
          <select
            name="place"
            aria-label="Où est-elle ?"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            className={cn(cellSelect, place === 'out' && 'text-danger')}
          >
            {places.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {moved && place === initialPlace && (
            <span className="-mt-1.5 block pb-1.5 text-xs text-mute">{moved}</span>
          )}
        </div>
        <select
          name="holderId"
          aria-label="Sortie par"
          defaultValue={weapon.holderId ?? ''}
          disabled={place !== 'out'}
          className={cn(cellSelect, 'disabled:cursor-default disabled:opacity-40')}
        >
          <option value="">{weapon.holderName ?? '—'}</option>
          {members.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          name="ownerId"
          aria-label="Propriétaire"
          defaultValue={weapon.ownerId ?? ''}
          className={cellSelect}
        >
          <option value="">La famille</option>
          {members.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <input
          name="note"
          aria-label="Note"
          maxLength={300}
          defaultValue={weapon.note}
          placeholder="—"
          className={cn(cellInput, 'italic')}
        />
        <div className="flex items-center justify-end gap-1">
          {dirty && (
            <button
              type="submit"
              disabled={pending}
              className="h-9 border border-ink px-2.5 text-[0.62rem] uppercase tracking-[0.16em] text-ink transition-[background-color,color] duration-150 hover:bg-ink hover:text-ground disabled:opacity-50"
            >
              {pending ? '…' : 'Enregistrer'}
            </button>
          )}
          {!dirty && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Supprimer l’arme ${weapon.serial ?? 'sans numéro'}`}
              title="Supprimer"
              className="grid size-9 place-items-center text-mute/60 transition-[color] duration-150 hover:text-danger"
            >
              <Icon name="close" className="size-4" />
            </button>
          )}
        </div>
      </div>
      {state?.error && (
        <p role="alert" className="pb-2 text-sm text-danger">
          {state.error}
        </p>
      )}
    </form>
  );
}
