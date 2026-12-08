'use client';

import { useState } from 'react';
import type { FormState } from '@/app/gestion/actions';
import { declareActivity } from '@/app/gestion/activity-actions';
import {
  ACTION_SUGGESTIONS,
  ACTIVITY_HELP,
  ACTIVITY_LABELS,
  count,
} from '@/config/management-labels';
import { cn } from '@/utils/cn';
import { Submit, useKeptForm } from './forms';
import { inputClass, labelClass, textareaClass } from './styles';

type Kind = keyof typeof ACTIVITY_LABELS;
type Option = { id: string; name: string };
export type RecentWithdrawal = {
  id: string;
  memberId: string;
  memberName: string;
  itemId: string;
  itemName: string;
  quantity: number;
  at: string;
};
type Line = { key: number; itemId: string; memberId: string; quantity: string; produced: boolean };

/** Produit par défaut : la récolte et le labo font rentrer des objets. */
const PRODUCES: Partial<Record<Kind, boolean>> = { HARVEST: true };

let nextKey = 1;
const emptyLine = (produced = false): Line => ({
  key: nextKey++,
  itemId: '',
  memberId: '',
  quantity: '',
  produced,
});

export function ActivityForm({
  kinds,
  members,
  items,
  recent,
  now,
}: {
  kinds: Kind[];
  members: Option[];
  items: Option[];
  recent: RecentWithdrawal[];
  now: string;
}) {
  const [kind, setKind] = useState<Kind>(kinds[0] ?? 'NPC_SALE');
  const [participants, setParticipants] = useState<string[]>([]);
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [used, setUsed] = useState<string[]>([]);
  const [formKey, setFormKey] = useState(0);
  const [state, onSubmit, pending] = useKeptForm(
    async (previous: FormState, formData: FormData) => {
      const result = await declareActivity(previous, formData);
      if (result?.ok) {
        // Déclaration enregistrée : formulaire remis à zéro.
        setParticipants([]);
        setLines([emptyLine(PRODUCES[kind])]);
        setUsed([]);
        setFormKey((k) => k + 1);
      }
      return result;
    },
  );

  const update = (key: number, patch: Partial<Line>) =>
    setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const toggleParticipant = (id: string) =>
    setParticipants((all) => (all.includes(id) ? all.filter((p) => p !== id) : [...all, id]));

  /** Un retrait récent devient une ligne « sortie » et son membre un participant. */
  const attachWithdrawal = (w: RecentWithdrawal) => {
    setUsed((all) => [...all, w.id]);
    setParticipants((all) => (all.includes(w.memberId) ? all : [...all, w.memberId]));
    setLines((all) => [
      ...all.filter((l) => l.itemId || l.quantity),
      {
        key: nextKey++,
        itemId: w.itemId,
        memberId: w.memberId,
        quantity: String(w.quantity),
        produced: false,
      },
    ]);
  };

  if (kinds.length === 0)
    return <p className="text-sm text-ivoire/50">Ton grade ne peut déclarer aucune activité.</p>;

  return (
    <form key={formKey} onSubmit={onSubmit} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-3">
        <legend className={cn(labelClass, 'mb-2')}>Type d’activité</legend>
        <div className="flex flex-wrap gap-2">
          {kinds.map((k) => (
            <label
              key={k}
              className="flex h-10 cursor-pointer items-center rounded-full px-4 text-sm text-ivoire/70 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.12)] transition-[background-color,color,box-shadow] duration-150 hover:text-ivoire has-[:checked]:bg-[#3a1016]/70 has-[:checked]:text-ivoire has-[:checked]:shadow-[inset_0_0_0_1px_rgba(184,154,86,0.45)]"
            >
              <input
                type="radio"
                name="kind"
                value={k}
                checked={kind === k}
                onChange={() => {
                  setKind(k);
                  setLines((all) =>
                    all.map((l) =>
                      l.itemId || l.quantity ? l : { ...l, produced: Boolean(PRODUCES[k]) },
                    ),
                  );
                }}
                className="sr-only"
              />
              {ACTIVITY_LABELS[k]}
            </label>
          ))}
        </div>
        <p className="text-sm text-ivoire/50">{ACTIVITY_HELP[kind]}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={labelClass}>
          Quand
          <input
            name="at"
            type="datetime-local"
            required
            defaultValue={now}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Précision
          <input
            name="label"
            maxLength={80}
            list={kind === 'ACTION' ? 'action-suggestions' : undefined}
            placeholder={kind === 'ACTION' ? 'ATM, Go Fast…' : 'Facultatif'}
            className={inputClass}
          />
          <datalist id="action-suggestions">
            {ACTION_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </label>
        <label className={labelClass}>
          {kind === 'TRANSACTION' ? 'Montant ($)' : 'Argent gagné ($)'}
          <input name="amount" type="number" min={0} defaultValue={0} className={inputClass} />
        </label>
        <label className={labelClass}>
          Argent
          <select name="money" defaultValue="DIRTY" className={inputClass}>
            <option value="DIRTY">Sale</option>
            <option value="CLEAN">Propre</option>
          </select>
        </label>
        {kind === 'TRANSACTION' && (
          <label className={labelClass}>
            Sens
            <select name="purchase" defaultValue="0" className={inputClass}>
              <option value="0">Vente (l’argent rentre)</option>
              <option value="1">Achat (l’argent sort)</option>
            </select>
          </label>
        )}
      </div>

      <fieldset>
        <legend className={cn(labelClass, 'mb-3')}>Participants</legend>
        <div className="flex flex-wrap gap-2">
          {members.map((m) => (
            <label
              key={m.id}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm text-ivoire/65 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.1)] transition-[background-color,color] duration-150 hover:text-ivoire has-[:checked]:bg-or/15 has-[:checked]:text-ivoire"
            >
              <input
                type="checkbox"
                name="participants"
                value={m.id}
                checked={participants.includes(m.id)}
                onChange={() => toggleParticipant(m.id)}
                className="size-4 accent-[#b89a56]"
              />
              {m.name}
            </label>
          ))}
          {members.length === 0 && (
            <p className="text-sm text-ivoire/45">Aucun membre enregistré.</p>
          )}
        </div>
      </fieldset>

      {recent.length > 0 && (
        <div className="rounded-xl bg-noir/40 p-4 shadow-[inset_0_0_0_1px_rgba(184,154,86,0.18)]">
          <p className="text-sm text-ivoire/75">
            Retraits des 2 dernières heures — clique pour les rattacher à cette déclaration :
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {recent.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  disabled={used.includes(w.id)}
                  onClick={() => attachWithdrawal(w)}
                  className="h-9 rounded-full bg-ivoire/[0.05] px-3.5 text-sm text-ivoire/80 transition-[background-color,opacity,scale] duration-150 hover:bg-or/15 active:scale-[0.96] disabled:opacity-35"
                >
                  {w.memberName} · {count(w.quantity)}x {w.itemName}{' '}
                  <span className="text-ivoire/40">{w.at}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className={cn(labelClass, 'mb-3')}>Objets</legend>
        {lines.map((line) => (
          <div key={line.key} className="grid gap-2 sm:grid-cols-[1.4fr_1.2fr_110px_150px_auto]">
            <select
              name="lineItem"
              value={line.itemId}
              onChange={(e) => update(line.key, { itemId: e.target.value })}
              aria-label="Objet"
              className={inputClass}
            >
              <option value="">Objet…</option>
              {items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </select>
            <select
              name="lineMember"
              value={line.memberId}
              onChange={(e) => update(line.key, { memberId: e.target.value })}
              aria-label="Membre"
              className={inputClass}
            >
              <option value="">Qui ? (facultatif)</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <input
              name="lineQty"
              type="number"
              min={1}
              value={line.quantity}
              onChange={(e) => update(line.key, { quantity: e.target.value })}
              placeholder="Qté"
              aria-label="Quantité"
              className={inputClass}
            />
            <select
              name="lineProduced"
              value={line.produced ? '1' : '0'}
              onChange={(e) => update(line.key, { produced: e.target.value === '1' })}
              aria-label="Sens"
              className={inputClass}
            >
              <option value="0">Sorti / utilisé</option>
              <option value="1">Produit / récolté</option>
            </select>
            <button
              type="button"
              onClick={() =>
                setLines((all) =>
                  all.length > 1
                    ? all.filter((l) => l.key !== line.key)
                    : [emptyLine(PRODUCES[kind])],
                )
              }
              aria-label="Retirer la ligne"
              className="grid h-11 w-11 place-items-center rounded-[10px] text-ivoire/45 transition-[background-color,color] duration-150 hover:bg-red-400/10 hover:text-red-300"
            >
              ×
            </button>
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() => setLines((all) => [...all, emptyLine(PRODUCES[kind])])}
            className="mt-1 h-10 rounded-[10px] px-3 text-sm text-or transition-[background-color,scale] duration-150 hover:bg-or/10 active:scale-[0.96]"
          >
            + Ajouter un objet
          </button>
        </div>
      </fieldset>

      <label className={labelClass}>
        Note
        <textarea name="note" rows={2} maxLength={1000} className={textareaClass} />
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <Submit pending={pending}>Déclarer</Submit>
        {state?.error && (
          <p
            role="alert"
            className="rounded-[10px] bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200"
          >
            {state.error}
          </p>
        )}
        {state?.ok && (
          <p role="status" className="text-sm text-emerald-300/90">
            Déclaration enregistrée.
          </p>
        )}
      </div>
    </form>
  );
}
