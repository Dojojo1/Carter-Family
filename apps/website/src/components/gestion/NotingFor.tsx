'use client';

import { useRef } from 'react';
import { chooseNotingFor } from '@/app/gestion/activity-actions';
import { inputClass } from './styles';

type Person = { id: string; name: string };

/**
 * Propriétaires (ADR 0026) : pour qui les actions sont notées. Le choix reste actif d'une action à
 * l'autre ; le bandeau doré le rappelle tant qu'on note pour quelqu'un d'autre.
 */
export function NotingForBar({
  members,
  current,
  back,
}: {
  members: Person[];
  /** Membre choisi, ou null : pour soi. */
  current: Person | null;
  /** Page où revenir après le choix. */
  back: 'activites' | 'braquages';
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      action={chooseNotingFor}
      className={
        current
          ? 'flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[0.875rem] border border-or/40 bg-or/[0.08] px-5 py-3'
          : 'flex flex-wrap items-center gap-x-5 gap-y-3 px-1'
      }
    >
      <input type="hidden" name="to" value={back} />
      <label className="flex items-center gap-3 whitespace-nowrap text-[0.78rem] uppercase tracking-[0.16em] text-mute">
        Je note pour
        <select
          name="member"
          defaultValue={current?.id ?? ''}
          onChange={() => form.current?.requestSubmit()}
          className={`${inputClass} w-auto min-w-48 normal-case tracking-normal`}
        >
          <option value="">Moi</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      {current && (
        <>
          <p className="text-[0.95rem] text-or">
            Tout ce que tu notes compte pour{' '}
            <strong className="font-semibold">{current.name}</strong>.
          </p>
          <button
            type="submit"
            name="self"
            value="1"
            className="ml-auto text-[0.72rem] uppercase tracking-[0.18em] text-mute underline-offset-4 transition-[color] duration-150 hover:text-ink hover:underline"
          >
            ✕ Revenir à moi
          </button>
        </>
      )}
    </form>
  );
}

/** Bouton « Noter pour … » d'un membre (Membres, espace perso) : ouvre Mes actions pour lui. */
export function NoteForButton({ memberId, name }: { memberId: string; name: string }) {
  return (
    <form action={chooseNotingFor}>
      <input type="hidden" name="member" value={memberId} />
      <input type="hidden" name="to" value="activites" />
      <button
        type="submit"
        className="whitespace-nowrap text-[0.72rem] uppercase tracking-[0.16em] text-mute underline-offset-4 transition-[color] duration-150 hover:text-or hover:underline"
      >
        Noter pour {name}
      </button>
    </form>
  );
}
