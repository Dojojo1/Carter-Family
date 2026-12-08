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

  const step = 'flex items-center gap-2.5 font-display text-lg text-ivoire';
  const stepNumber =
    'grid size-6 place-items-center rounded-full bg-or/15 font-sans text-xs tabular-nums text-or';
  const chip =
    'flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm text-ivoire/65 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.1)] transition-[background-color,color,box-shadow] duration-150 hover:text-ivoire';

  return (
    <form key={formKey} onSubmit={onSubmit} className="flex flex-col gap-7">
      {/* 1. Type */}
      <fieldset className="flex flex-col gap-3">
        <legend className={cn(step, 'mb-3')}>
          <span className={stepNumber}>1</span>
          Quoi
        </legend>
        <div className="grid grid-cols-3 gap-1.5">
          {kinds.map((k) => (
            <label
              key={k}
              className="flex h-10 cursor-pointer items-center justify-center rounded-[10px] text-sm text-ivoire/65 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.1)] transition-[background-color,color,box-shadow] duration-150 hover:text-ivoire has-[:checked]:bg-[#3a1016]/70 has-[:checked]:text-ivoire has-[:checked]:shadow-[inset_0_0_0_1px_rgba(184,154,86,0.45)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-or"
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
        <p className="text-pretty text-sm text-ivoire/50">{ACTIVITY_HELP[kind]}</p>
        <div className="grid grid-cols-2 gap-3">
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
        </div>
      </fieldset>

      {/* 2. Participants */}
      <fieldset>
        <legend className={cn(step, 'mb-3')}>
          <span className={stepNumber}>2</span>
          Qui
          {participants.length > 0 && (
            <span className="font-sans text-xs text-ivoire/45">
              {participants.length} sélectionné{participants.length > 1 ? 's' : ''}
            </span>
          )}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {members.map((m) => (
            <label
              key={m.id}
              className={cn(
                chip,
                'has-[:checked]:bg-or/15 has-[:checked]:text-ivoire has-[:checked]:shadow-[inset_0_0_0_1px_rgba(184,154,86,0.4)]',
              )}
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

      {/* 3. Objets */}
      <fieldset className="flex flex-col gap-2">
        <legend className={cn(step, 'mb-3')}>
          <span className={stepNumber}>3</span>
          Objets
        </legend>

        {recent.some((w) => !used.includes(w.id)) && (
          <div className="mb-2 rounded-xl bg-noir/40 p-3 shadow-[inset_0_0_0_1px_rgba(184,154,86,0.18)]">
            <p className="text-xs text-ivoire/60">Retraits récents — un clic pour les rattacher</p>
            <ul className="mt-2 flex flex-col gap-1">
              {recent
                .filter((w) => !used.includes(w.id))
                .map((w) => (
                  <li key={w.id}>
                    <button
                      type="button"
                      onClick={() => attachWithdrawal(w)}
                      className="flex h-9 w-full items-center gap-2 rounded-[8px] px-2.5 text-left text-sm text-ivoire/80 transition-[background-color] duration-150 hover:bg-or/10"
                    >
                      <span className="text-or">+</span>
                      <span className="min-w-0 flex-1 truncate">
                        {w.memberName} · {count(w.quantity)}x {w.itemName}
                      </span>
                      <span className="text-xs tabular-nums text-ivoire/40">{w.at}</span>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {lines.map((line) => (
          <div
            key={line.key}
            className="grid grid-cols-[minmax(0,1fr)_84px_40px] gap-2 rounded-xl bg-noir/30 p-2 shadow-[inset_0_0_0_1px_rgba(231,224,210,0.05)]"
          >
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
              className="grid size-11 place-items-center rounded-[10px] text-ivoire/45 transition-[background-color,color] duration-150 hover:bg-red-400/10 hover:text-red-300"
            >
              ×
            </button>
            <select
              name="lineMember"
              value={line.memberId}
              onChange={(e) => update(line.key, { memberId: e.target.value })}
              aria-label="Membre"
              className={cn(inputClass, 'h-10 text-ivoire/80')}
            >
              <option value="">Qui ? (facultatif)</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select
              name="lineProduced"
              value={line.produced ? '1' : '0'}
              onChange={(e) => update(line.key, { produced: e.target.value === '1' })}
              aria-label="Sens"
              className={cn(inputClass, 'col-span-2 h-10 text-ivoire/80')}
            >
              <option value="0">Sorti / utilisé</option>
              <option value="1">Produit / récolté</option>
            </select>
          </div>
        ))}
        <div>
          <button
            type="button"
            onClick={() => setLines((all) => [...all, emptyLine(PRODUCES[kind])])}
            className="h-10 rounded-[10px] px-3 text-sm text-or transition-[background-color,scale] duration-150 hover:bg-or/10 active:scale-[0.96]"
          >
            + Ajouter un objet
          </button>
        </div>
      </fieldset>

      {/* 4. Argent */}
      <fieldset className="flex flex-col gap-3">
        <legend className={cn(step, 'mb-3')}>
          <span className={stepNumber}>4</span>
          Argent
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>
            {kind === 'TRANSACTION' ? 'Montant ($)' : 'Gagné ($)'}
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
            <label className={cn(labelClass, 'col-span-2')}>
              Sens
              <select name="purchase" defaultValue="0" className={inputClass}>
                <option value="0">Vente (l’argent rentre)</option>
                <option value="1">Achat (l’argent sort)</option>
              </select>
            </label>
          )}
        </div>
        <label className={labelClass}>
          Note
          <textarea name="note" rows={2} maxLength={1000} className={textareaClass} />
        </label>
      </fieldset>

      <div className="flex flex-col gap-3">
        <Submit pending={pending} className="w-full">
          Déclarer
        </Submit>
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
