'use client';

import Image from 'next/image';
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { declareActivity, deleteActivity } from '@/app/gestion/activity-actions';
import {
  ACTION_SUGGESTIONS,
  ACTIVITY_LABELS,
  count,
  HEIST_MAX_PEOPLE,
  HEIST_SUGGESTIONS,
} from '@/config/management-labels';
import { cn } from '@/utils/cn';
import { imageUrl } from '@/utils/image-url';
import { matchesSearch } from '@/utils/plain-text';
import { Suggestions } from './NameSuggest';

/**
 * La feuille et ses messages sont posés directement dans la page : sous un cadre en verre (flou
 * d'arrière-plan), « fixed » se placerait par rapport au cadre et non à l'écran.
 */
const noSubscribe = () => () => {};
const usePageBody = () =>
  useSyncExternalStore(
    noSubscribe,
    () => document.body,
    () => null,
  );

type Kind = keyof typeof ACTIVITY_LABELS;
type Option = { id: string; name: string };
type Item = Option & { category: string };
type Person = Option & { avatarId: string | null };

/** Les objets proposés selon le type : on vend et on échange de la drogue, on récolte des matières… */
const ITEMS_FOR: Record<Kind, string[]> = {
  NPC_SALE: ['DRUGS'],
  TRANSACTION: ['DRUGS'],
  LAB: ['LAB'],
  HARVEST: ['RAW_MATERIALS'],
  ACTION: [],
  HEIST: [],
};

/** Chaque type : une phrase courte, son pictogramme et si les objets entrent ou sortent. */
const KINDS: Record<Kind, { sub: string; path: string; produces: boolean }> = {
  NPC_SALE: { sub: 'à un PNJ', path: 'M3 7h18l-2 12H5zM8 7a4 4 0 0 1 8 0', produces: false },
  TRANSACTION: { sub: 'avec un joueur', path: 'M7 7h13l-3-3M17 17H4l3 3', produces: false },
  LAB: {
    sub: 'fabrication',
    path: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3',
    produces: true,
  },
  HARVEST: {
    sub: 'matières premières',
    path: 'M12 21V9M12 9c0-3 2-6 6-6 0 4-3 6-6 6zM12 13c0-3-2-5-6-5 0 4 3 5 6 5z',
    produces: true,
  },
  ACTION: { sub: 'ATM, Go Fast…', path: 'M13 2L4 14h7l-1 8 9-12h-7z', produces: false },
  HEIST: {
    sub: 'Armurerie, Fleeca…',
    path: 'M4 10h16v10H4zM8 10V7a4 4 0 0 1 8 0v3',
    produces: false,
  },
};
const STEPS = 5;

function Glyph({ path, className }: { path: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn(
        'fill-none stroke-current stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]',
        className,
      )}
    >
      <path d={path} />
    </svg>
  );
}

const frenchPlural = (name: string, quantity: number) => {
  const words = name.toLowerCase().split(' ');
  if (quantity > 1 && words[0] && !/[sx]$/.test(words[0])) words[0] += 's';
  return `${count(quantity)} ${words.join(' ')}`;
};

/**
 * « Noter ce que j'ai fait » : un bouton, puis cinq écrans très simples (quoi, objets, montant,
 * avec qui, vérification). Le compte qui note est ajouté d'office par le serveur.
 */
export function NoteFlow({
  kinds,
  items,
  people,
  crews = [],
}: {
  kinds: Kind[];
  items: Item[];
  people: Person[];
  /** Groupes connus, proposés pour une transac (ADR 0027). */
  crews?: string[];
}) {
  const body = usePageBody();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Kind | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});
  const [find, setFind] = useState('');
  const [amount, setAmount] = useState('');
  const continueButton = useRef<HTMLButtonElement>(null);
  /** Une touche du pavé du montant : un chiffre, « 00 » ou « del ». */
  const press = (k: string) =>
    setAmount((a) => (k === 'del' ? a.slice(0, -1) : (a + k).replace(/^0+/, '').slice(0, 7)));
  const [money, setMoney] = useState<'DIRTY' | 'CLEAN'>('DIRTY');
  const [withIds, setWithIds] = useState<string[]>([]);
  const [label, setLabel] = useState('');
  const [crew, setCrew] = useState('');
  /** Transac : on récupère (la drogue rentre, l'argent part) au lieu de vendre. */
  const [purchase, setPurchase] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState<{ id: string; kind: Kind } | null>(null);
  const [pending, startTransition] = useTransition();
  const trigger = useRef<HTMLElement | null>(null);
  const sheet = useRef<HTMLDivElement>(null);

  /** Toucher une tuile ouvre la feuille directement sur les objets de ce type. */
  const start = (k: Kind, from: HTMLElement) => {
    trigger.current = from;
    setStep(1);
    setKind(k);
    setQty({});
    setFind('');
    setAmount('');
    setMoney('DIRTY');
    setWithIds([]);
    setLabel('');
    setCrew('');
    setPurchase(false);
    setNote('');
    setError('');
    setOpen(true);
  };
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    sheet.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  // Montant : les chiffres du clavier (rangée du haut, en AZERTY aussi, ou pavé numérique)
  // remplissent le pavé à l'écran ; Retour arrière efface, Entrée continue.
  useEffect(() => {
    if (!open || step !== 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return;
      const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1];
      if (digit) press(digit);
      else if (e.key === 'Backspace' || e.key === 'Delete') press('del');
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement))
        continueButton.current?.click();
      else return;
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open, step]);

  // Le message « Annuler » disparaît seul après quelques secondes.
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(null), 6500);
    return () => clearTimeout(t);
  }, [saved]);

  const meta = kind ? KINDS[kind] : null;
  const chosen = Object.entries(qty).filter(([, q]) => q > 0);
  const nameOf = new Map(items.map((i) => [i.id, i.name]));
  const shown = items
    .filter((i) => kind !== null && ITEMS_FOR[kind].includes(i.category))
    .filter((i) => matchesSearch(i.name, find))
    .sort((a, b) => (qty[b.id] ?? 0) - (qty[a.id] ?? 0));
  const setItem = (id: string, value: number) =>
    setQty((all) => ({ ...all, [id]: Math.max(0, Math.min(99_999, value)) }));
  const total = Number(amount) || 0;

  const save = () => {
    if (!kind) return;
    const fd = new FormData();
    fd.set('kind', kind);
    fd.set('label', label);
    fd.set('crew', crew.trim());
    fd.set('note', note);
    fd.set('amount', String(total));
    fd.set('money', money);
    fd.set('purchase', kind === 'TRANSACTION' && purchase ? '1' : '0');
    for (const id of withIds) fd.append('participants', id);
    for (const [id, q] of chosen) {
      fd.append('lineItem', id);
      fd.append('lineMember', '');
      fd.append('lineQty', String(q));
      fd.append('lineProduced', KINDS[kind].produces || bought ? '1' : '0');
    }
    setError('');
    startTransition(async () => {
      const result = await declareActivity(undefined, fd);
      if (!result?.ok) {
        setError(result?.error ?? 'Ça n’a pas marché. Réessaie.');
        return;
      }
      setOpen(false);
      setDone(true);
      setTimeout(() => setDone(false), 1100);
      if (result.id) setSaved({ id: result.id, kind });
      trigger.current?.focus();
    });
  };

  const undo = () => {
    if (!saved) return;
    const fd = new FormData();
    fd.set('id', saved.id);
    setSaved(null);
    startTransition(() => deleteActivity(fd));
  };

  /** Une action se choisit dans sa liste (ATM, Go Fast…) au lieu d'objets. */
  const choices =
    kind === 'ACTION' ? ACTION_SUGGESTIONS : kind === 'HEIST' ? HEIST_SUGGESTIONS : null;
  const pickAction = choices !== null;
  /** Une transac se fait toujours avec un groupe. */
  const askCrew = kind === 'TRANSACTION';
  /** Transac où l'on récupère : les objets rentrent, l'argent sort. */
  const bought = askCrew && purchase;
  const missingCrew = askCrew && !crew.trim();
  /** Braquage : quatre participants au plus, celui qui note compris. */
  const maxOthers = kind === 'HEIST' ? HEIST_MAX_PEOPLE - 1 : Infinity;
  const next = () => (step < STEPS - 1 ? setStep(step + 1) : save());
  const nextLabel =
    step === 4
      ? 'Noter'
      : step === 1 && pickAction
        ? label
          ? 'Continuer'
          : 'Choisis dans la liste'
        : step === 1 && missingCrew
          ? 'Indique le groupe'
          : step === 1 && chosen.length === 0
            ? 'Aucun objet, continuer'
            : step === 3 && withIds.length === 0
              ? 'Personne d’autre, continuer'
              : 'Continuer';

  return (
    <>
      <div
        role="group"
        aria-label="Noter une action"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6"
      >
        {kinds.map((k) => (
          <KindTile key={k} kind={k} onClick={(e) => start(k, e.currentTarget)} />
        ))}
      </div>

      {body &&
        createPortal(
          <>
            {/* Fond et feuille : centrée sur ordinateur, posée en bas sur téléphone. */}
            <div
              aria-hidden
              onClick={close}
              className={cn(
                'fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] transition-opacity duration-300',
                open ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            />
            <div
              ref={sheet}
              role="dialog"
              aria-modal="true"
              aria-label="Noter une action"
              aria-hidden={!open}
              inert={!open}
              tabIndex={-1}
              className={cn(
                'fixed bottom-0 left-1/2 z-50 flex h-[min(92dvh,51.25rem)] w-full -translate-x-1/2 flex-col overflow-hidden rounded-t-[1.625rem] border border-b-0 border-line bg-raised font-gestion text-ink outline-none',
                'transition-[translate,scale,opacity] duration-500 ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none',
                'sm:top-1/2 sm:bottom-auto sm:h-[min(47.5rem,calc(100dvh-3.75rem))] sm:w-[min(35rem,calc(100%-2.5rem))] sm:rounded-[1.5rem] sm:border-b',
                open
                  ? 'translate-y-0 sm:-translate-y-1/2'
                  : 'pointer-events-none translate-y-full sm:-translate-y-[46%] sm:scale-[0.96] sm:opacity-0',
              )}
            >
              <div className="flex h-[3.75rem] flex-none items-center justify-between px-3.5 pt-3">
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  disabled={step === 0}
                  className="flex h-11 min-w-11 items-center gap-1 rounded-full px-2.5 text-[0.95rem] text-mute transition-[color,opacity] hover:text-ink disabled:opacity-0"
                >
                  <Glyph path="M15 5l-7 7 7 7" className="size-5" />
                  Retour
                </button>
                <div className="flex gap-1.5" aria-label={`Étape ${step + 1} sur ${STEPS}`}>
                  {Array.from({ length: STEPS }, (_, i) => (
                    <i
                      key={i}
                      className={cn(
                        'h-[7px] rounded-full transition-[width,background-color] duration-300',
                        i === step ? 'w-[1.375rem] bg-ink' : 'w-[7px] bg-line',
                      )}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="h-11 rounded-full px-2.5 text-[0.95rem] text-mute transition-[color] hover:text-ink"
                >
                  Annuler
                </button>
              </div>

              <div className="relative flex-1 overflow-hidden">
                <Step index={0} step={step}>
                  <Question hint="Touche ce qui correspond.">
                    Qu’est-ce que tu as fait&nbsp;?
                  </Question>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {kinds.map((k) => (
                      <KindTile
                        key={k}
                        kind={k}
                        pressed={kind === k}
                        onClick={() => {
                          setKind(k);
                          setTimeout(() => setStep(1), 180);
                        }}
                      />
                    ))}
                  </div>
                </Step>

                <Step index={1} step={step}>
                  {pickAction ? (
                    <>
                      <Question hint="Touche ce que vous avez fait.">
                        {kind === 'HEIST' ? 'Quel braquage' : 'Quelle action'}&nbsp;?
                      </Question>
                      <div
                        className="mt-6 grid grid-cols-2 gap-3"
                        role="group"
                        aria-label="Quelle action"
                      >
                        {(choices ?? []).map((s) => (
                          <button
                            key={s}
                            type="button"
                            aria-pressed={label === s}
                            onClick={() => {
                              setLabel(s);
                              setTimeout(() => setStep(2), 180);
                            }}
                            className={cn(
                              'flex h-[5.25rem] items-center justify-center rounded-2xl text-[1.15rem] shadow-[inset_0_0_0_1px_var(--color-line)] transition-[background-color,color,box-shadow,scale] duration-200 hover:shadow-[inset_0_0_0_1px_var(--color-mute)] active:scale-[0.97]',
                              label === s && 'bg-ink text-ground shadow-none',
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      {askCrew && (
                        <div className="mb-7">
                          <div
                            role="group"
                            aria-label="Sens de la transac"
                            className="mb-7 grid grid-cols-2 gap-1.5 rounded-2xl bg-ground/60 p-1.5 shadow-[inset_0_0_0_1px_var(--color-line)]"
                          >
                            {(
                              [
                                [false, 'On vend', 'la drogue part, l’argent rentre'],
                                [true, 'On récupère', 'la drogue rentre, l’argent part'],
                              ] as const
                            ).map(([value, title, sub]) => (
                              <button
                                key={title}
                                type="button"
                                aria-pressed={purchase === value}
                                onClick={() => setPurchase(value)}
                                className={cn(
                                  'rounded-xl px-4 py-3 text-left transition-[background-color,color] duration-150',
                                  purchase === value
                                    ? 'bg-ink text-ground'
                                    : 'text-ink hover:bg-white/[0.04]',
                                )}
                              >
                                <span className="block text-[1rem] font-medium">{title}</span>
                                <span
                                  className={cn(
                                    'block text-[0.8rem]',
                                    purchase === value ? 'text-ground/70' : 'text-mute',
                                  )}
                                >
                                  {sub}
                                </span>
                              </button>
                            ))}
                          </div>
                          <Question hint="Tape son nom ou touche un groupe déjà connu.">
                            Avec quel groupe&nbsp;?
                          </Question>
                          <label className="mt-5 block">
                            <span className="sr-only">Nom du groupe</span>
                            <input
                              value={crew}
                              onChange={(e) => setCrew(e.target.value)}
                              maxLength={60}
                              autoComplete="off"
                              placeholder="Nom du groupe"
                              className="h-12 w-full rounded-xl bg-ground/60 px-4 text-[1.05rem] text-ink shadow-[inset_0_0_0_1px_var(--color-line)] outline-none placeholder:text-mute focus:shadow-[inset_0_0_0_1px_var(--color-mute)]"
                            />
                          </label>
                          <Suggestions
                            names={crews}
                            value={crew}
                            onPick={setCrew}
                            className="mt-3"
                          />
                        </div>
                      )}
                      <Question
                        hint={
                          meta?.produces
                            ? 'Ce qui est sorti du labo ou de la récolte.'
                            : bought
                              ? 'Ce que vous avez récupéré auprès du groupe.'
                              : 'Ce que tu as vendu, donné ou utilisé.'
                        }
                      >
                        {meta?.produces
                          ? 'Qu’est-ce que tu as produit ?'
                          : bought
                            ? 'Qu’est-ce qui est rentré ?'
                            : 'Qu’est-ce qui est parti ?'}
                      </Question>
                      <label className="mt-5 flex h-11 items-center gap-2 rounded-xl bg-ground/60 px-3.5 text-mute shadow-[inset_0_0_0_1px_var(--color-line)]">
                        <Glyph
                          path="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4"
                          className="size-4"
                        />
                        <span className="sr-only">Chercher un objet</span>
                        <input
                          value={find}
                          onChange={(e) => setFind(e.target.value)}
                          placeholder="Chercher un objet"
                          className="h-full min-w-0 flex-1 bg-transparent text-[1rem] text-ink outline-none placeholder:text-mute"
                        />
                      </label>
                      <div className="mt-2.5">
                        {shown.length === 0 && (
                          <p className="py-8 text-mute">Aucun objet à ce nom.</p>
                        )}
                        {shown.map((i) => {
                          const v = qty[i.id] ?? 0;
                          return (
                            <div
                              key={i.id}
                              className="flex min-h-[3.875rem] items-center gap-3 border-b border-line"
                            >
                              <span className="min-w-0 flex-1 text-[1rem]">{i.name}</span>
                              <span
                                className={cn(
                                  'flex h-11 items-center rounded-[0.875rem] shadow-[inset_0_0_0_1px_var(--color-line)] transition-[background-color,color]',
                                  v > 0 && 'bg-ink text-ground shadow-none',
                                )}
                              >
                                <button
                                  type="button"
                                  aria-label={`Moins de ${i.name}`}
                                  disabled={!v}
                                  onClick={() => setItem(i.id, v - 1)}
                                  className="grid h-11 w-12 place-items-center text-[1.4rem] disabled:opacity-20"
                                >
                                  −
                                </button>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={5}
                                  value={v || ''}
                                  placeholder="0"
                                  aria-label={`Quantité de ${i.name}`}
                                  onFocus={(e) => e.currentTarget.select()}
                                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                                  onChange={(e) =>
                                    setItem(i.id, Number(e.target.value.replace(/\D/g, '')))
                                  }
                                  className="h-full w-[3.25rem] rounded-lg bg-transparent text-center text-[1rem] font-medium outline-none placeholder:text-current placeholder:opacity-60 focus:bg-[rgba(127,127,127,.18)]"
                                />
                                <button
                                  type="button"
                                  aria-label={`Plus de ${i.name}`}
                                  onClick={() => setItem(i.id, v + 1)}
                                  className="grid h-11 w-12 place-items-center text-[1.4rem]"
                                >
                                  +
                                </button>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </Step>

                <Step index={2} step={step}>
                  <Question hint="Laisse 0 si rien.">
                    {bought ? 'Combien ça a coûté' : 'Combien ça a rapporté'}&nbsp;?
                  </Question>
                  <div className="mt-7 text-center">
                    <output
                      aria-live="polite"
                      className="block font-didone text-[4.2rem] leading-none tracking-[-0.03em] tabular-nums"
                    >
                      {count(total)}
                      <small className="ml-1.5 text-[2.1rem] text-mute">$</small>
                    </output>
                    <div
                      role="group"
                      aria-label="Type d’argent"
                      className="mt-4 inline-flex rounded-xl p-[3px] shadow-[inset_0_0_0_1px_var(--color-line)]"
                    >
                      {(
                        [
                          ['DIRTY', 'Argent sale'],
                          ['CLEAN', 'Argent propre'],
                        ] as const
                      ).map(([m, text]) => (
                        <button
                          key={m}
                          type="button"
                          aria-pressed={money === m}
                          onClick={() => setMoney(m)}
                          className={cn(
                            'h-9 rounded-[0.5625rem] px-4 text-[0.92rem] text-mute transition-[background-color,color] duration-200',
                            money === m && 'bg-ink font-medium text-ground',
                          )}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    {[500, 1000, 5000].map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAmount(String(Math.min(9_999_999, total + a)))}
                        className="h-[2.375rem] rounded-full px-4 text-[0.92rem] shadow-[inset_0_0_0_1px_var(--color-line)] transition-[box-shadow] hover:shadow-[inset_0_0_0_1px_var(--color-mute)]"
                      >
                        +{count(a)}
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k) => (
                      <button
                        key={k}
                        type="button"
                        aria-label={k === 'del' ? 'Effacer' : undefined}
                        onClick={() => press(k)}
                        className="grid h-[3.625rem] place-items-center rounded-2xl bg-ground/60 text-[1.6rem] transition-[background-color] duration-100 hover:bg-ground active:bg-line"
                      >
                        {k === 'del' ? (
                          <Glyph
                            path="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"
                            className="size-6"
                          />
                        ) : (
                          k
                        )}
                      </button>
                    ))}
                  </div>
                </Step>

                <Step index={3} step={step}>
                  <Question
                    hint={
                      kind === 'HEIST'
                        ? `Jusqu’à ${HEIST_MAX_PEOPLE} participants, toi compris.`
                        : 'Touche les membres présents, ou passe si personne n’était là.'
                    }
                  >
                    Tu étais avec qui&nbsp;?
                  </Question>
                  {people.length === 0 ? (
                    <p className="py-8 text-mute">Aucun autre membre pour l’instant.</p>
                  ) : (
                    <div className="mt-6 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
                      {people.map((p) => {
                        const on = withIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() =>
                              setWithIds((all) =>
                                on
                                  ? all.filter((x) => x !== p.id)
                                  : all.length < maxOthers
                                    ? [...all, p.id]
                                    : all,
                              )
                            }
                            className="group flex min-w-0 flex-col items-center gap-2 text-[0.92rem]"
                          >
                            <span
                              className={cn(
                                'relative grid size-[4.75rem] place-items-center rounded-full transition-[box-shadow,scale] duration-200 group-active:scale-[0.94]',
                                on
                                  ? 'shadow-[0_0_0_2px_var(--color-ink)]'
                                  : 'shadow-[0_0_0_1px_var(--color-line)]',
                              )}
                            >
                              <span className="absolute inset-0 overflow-hidden rounded-full">
                                {p.avatarId ? (
                                  <Image
                                    src={imageUrl(p.avatarId)}
                                    alt=""
                                    width={152}
                                    height={152}
                                    unoptimized
                                    className={cn(
                                      'size-full object-cover transition-[filter] duration-200',
                                      !on && 'grayscale',
                                    )}
                                  />
                                ) : (
                                  <span className="grid size-full place-items-center font-didone text-[1.8rem] text-mute">
                                    {p.name.slice(0, 1)}
                                  </span>
                                )}
                              </span>
                              <span
                                aria-hidden
                                className={cn(
                                  'absolute right-0.5 bottom-0.5 grid size-[1.375rem] place-items-center rounded-full bg-ink text-ground transition-[scale] duration-200',
                                  on ? 'scale-100' : 'scale-0',
                                )}
                              >
                                <Glyph
                                  path="M5 12l5 5 9-11"
                                  className="size-[0.8125rem] stroke-[3]"
                                />
                              </span>
                            </span>
                            <span className="max-w-full truncate">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </Step>

                <Step index={4} step={step}>
                  <Question hint="Vérifie, puis touche « Noter ».">C’est bon&nbsp;?</Question>
                  <div className="mt-5 border-t border-line">
                    <Recap
                      path={meta?.path ?? ''}
                      title={kind ? ACTIVITY_LABELS[kind] : ''}
                      sub={askCrew ? (bought ? 'on récupère' : 'on vend') : (meta?.sub ?? '')}
                      onEdit={() => setStep(0)}
                    />
                    <Recap
                      path="M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8"
                      title={
                        pickAction
                          ? label || 'À choisir'
                          : chosen.length
                            ? chosen
                                .map(([id, q]) => frenchPlural(nameOf.get(id) ?? '', q))
                                .join(', ')
                            : 'Aucun objet'
                      }
                      sub={
                        pickAction
                          ? kind === 'HEIST'
                            ? 'braquage'
                            : 'action'
                          : meta?.produces
                            ? 'produit'
                            : bought
                              ? 'rentré'
                              : 'parti'
                      }
                      onEdit={() => setStep(1)}
                    />
                    {askCrew && (
                      <Recap
                        path="M17 20a5 5 0 0 0-10 0M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM20 18a4 4 0 0 0-3-3.9M4 18a4 4 0 0 1 3-3.9"
                        title={crew.trim() || 'À indiquer'}
                        sub="groupe"
                        onEdit={() => setStep(1)}
                      />
                    )}
                    <Recap
                      path="M12 3v18M17 7H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H6"
                      title={`${count(total)} $`}
                      sub={`${bought ? 'payé en ' : ''}${money === 'DIRTY' ? 'argent sale' : 'argent propre'}`}
                      onEdit={() => setStep(2)}
                    />
                    <Recap
                      path="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0"
                      title={
                        withIds.length
                          ? `Avec ${people
                              .filter((p) => withIds.includes(p.id))
                              .map((p) => p.name)
                              .join(', ')}`
                          : 'Personne d’autre'
                      }
                      sub="participants"
                      onEdit={() => setStep(3)}
                    />
                  </div>
                  <label className="mt-4 block">
                    <span className="sr-only">Un mot en plus (facultatif)</span>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={1000}
                      placeholder="Un mot en plus ? (facultatif)"
                      className="min-h-[5.25rem] w-full resize-none rounded-[0.875rem] bg-ground/60 px-4 py-3.5 text-[1rem] text-ink shadow-[inset_0_0_0_1px_var(--color-line)] outline-none placeholder:text-mute focus:shadow-[inset_0_0_0_1px_var(--color-mute)]"
                    />
                  </label>
                  {error && (
                    <p role="alert" className="mt-3 text-[0.95rem] text-danger">
                      {error}
                    </p>
                  )}
                </Step>
              </div>

              {step > 0 && (
                <div className="flex-none px-5 pt-3 pb-[calc(1.125rem+env(safe-area-inset-bottom))] sm:px-7 sm:pb-6">
                  <button
                    ref={continueButton}
                    type="button"
                    onClick={next}
                    disabled={pending || (step === 1 && ((pickAction && !label) || missingCrew))}
                    aria-busy={pending}
                    className="h-14 w-full rounded-2xl bg-ink text-[1.05rem] font-medium text-ground transition-[background-color,scale,opacity] duration-200 hover:bg-white active:scale-[0.98] disabled:opacity-60"
                  >
                    {pending ? 'Un instant…' : nextLabel}
                  </button>
                </div>
              )}
            </div>

            {/* Confirmation, puis possibilité d'annuler quelques secondes. */}
            <div
              aria-live="polite"
              className="pointer-events-none fixed inset-0 z-[60] grid place-items-center"
            >
              <div
                className={cn(
                  'flex size-[10.75rem] flex-col items-center justify-center gap-2.5 rounded-[1.875rem] bg-[rgba(31,31,31,.94)] shadow-[inset_0_0_0_1px_var(--color-line)] backdrop-blur-xl transition-[opacity,scale] duration-300 motion-reduce:transition-none',
                  done ? 'scale-100 opacity-100' : 'scale-[0.8] opacity-0',
                )}
              >
                {done && (
                  <>
                    <Glyph path="M5 12.5l4.5 4.5L19 7.5" className="size-16 stroke-[2.4]" />
                    <b className="font-didone text-[1.25rem] font-normal">C’est noté</b>
                  </>
                )}
              </div>
            </div>
            <div
              className={cn(
                'fixed bottom-[calc(1.75rem+env(safe-area-inset-bottom))] left-1/2 z-[55] flex -translate-x-1/2 items-center gap-4 whitespace-nowrap rounded-2xl bg-[#1f1f1f] py-2.5 pr-2.5 pl-5 font-gestion shadow-[inset_0_0_0_1px_var(--color-line),0_0.875rem_2.5rem_#000] transition-[opacity,translate] duration-300',
                saved ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-5 opacity-0',
              )}
            >
              <span>{saved ? `${ACTIVITY_LABELS[saved.kind]} notée` : ''}</span>
              <button
                type="button"
                onClick={undo}
                tabIndex={saved ? 0 : -1}
                className="h-10 rounded-[0.625rem] px-3 font-medium transition-[background-color] hover:bg-white/5"
              >
                Annuler
              </button>
            </div>
          </>,
          body,
        )}
    </>
  );
}

function Step({ index, step, children }: { index: number; step: number; children: ReactNode }) {
  return (
    <div
      aria-hidden={index !== step}
      inert={index !== step}
      className={cn(
        'absolute inset-0 overflow-y-auto px-5 pt-1.5 pb-5 transition-[translate,opacity] duration-[450ms] ease-[cubic-bezier(.32,.72,0,1)] motion-reduce:transition-none sm:px-7',
        index < step && 'pointer-events-none -translate-x-1/4 opacity-0',
        index > step && 'pointer-events-none translate-x-1/4 opacity-0',
      )}
    >
      {children}
    </div>
  );
}

function Question({ id, hint, children }: { id?: string; hint: string; children: ReactNode }) {
  return (
    <>
      <h2
        id={id}
        className="text-balance font-didone text-[2.1rem] leading-[1.08] tracking-[-0.02em]"
      >
        {children}
      </h2>
      <p className="mt-2 text-mute">{hint}</p>
    </>
  );
}

function Recap({
  path,
  title,
  sub,
  onEdit,
}: {
  path: string;
  title: string;
  sub: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center gap-3.5 border-b border-line py-3.5">
      <Glyph path={path} className="size-5 flex-none text-mute" />
      <span className="min-w-0 flex-1">
        <b className="block font-medium">{title}</b>
        <small className="text-[0.82rem] text-mute">{sub}</small>
      </span>
      <button
        type="button"
        onClick={onEdit}
        className="h-11 px-1 text-[0.8rem] uppercase tracking-[0.1em] text-mute underline underline-offset-[5px] transition-[color] hover:text-ink"
      >
        Modifier
      </button>
    </div>
  );
}

function KindTile({
  kind,
  pressed,
  onClick,
}: {
  kind: Kind;
  pressed?: boolean;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'flex min-h-32 flex-col justify-between rounded-[1.25rem] bg-ground/60 p-5 text-left shadow-[inset_0_0_0_1px_var(--color-line)] transition-[background-color,box-shadow,scale] duration-200 hover:bg-raised hover:shadow-[inset_0_0_0_1px_var(--color-mute)] active:scale-[0.96]',
        pressed && 'shadow-[inset_0_0_0_2px_var(--color-ink)]',
      )}
    >
      <Glyph path={KINDS[kind].path} className="size-[1.875rem]" />
      <span>
        <b className="block text-[1.1rem] font-medium">{ACTIVITY_LABELS[kind]}</b>
        <small className="block text-[0.85rem] text-mute">{KINDS[kind].sub}</small>
      </span>
    </button>
  );
}
