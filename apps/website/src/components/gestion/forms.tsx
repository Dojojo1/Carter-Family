'use client';

import { DateTimeField } from '@/components/gestion/DateTimeField';
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useFormStatus } from 'react-dom';
import {
  createMemberAccount,
  resetAccountPassword,
  setDiscordUser,
} from '@/app/gestion/account-actions';
import { changePassword, login } from '@/app/gestion/auth-actions';
import type { FormState } from '@/app/gestion/form-state';
import { createGrade } from '@/app/gestion/grade-actions';
import { createMember, updateMember } from '@/app/gestion/member-actions';
import { cn } from '@/utils/cn';
import {
  ghostButtonClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  STATUS_LABELS,
  textareaClass,
} from './styles';

/**
 * Envoi d'un formulaire sans le vider : React vide sinon tous les champs après chaque envoi,
 * même quand le serveur renvoie une erreur. Le formulaire n'est vidé qu'après un succès.
 */
export function useKeptForm(action: (state: FormState, formData: FormData) => Promise<FormState>) {
  const [state, run, pending] = useActionState<FormState, FormData>(action, undefined);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(
      event.currentTarget,
      (event.nativeEvent as SubmitEvent).submitter,
    );
    startTransition(() => run(formData));
  };
  return [state, onSubmit, pending] as const;
}

/**
 * Après un enregistrement réussi, referme le bloc repliable (« Modifier ») qui contient le
 * formulaire. `state` change à chaque envoi : deux enregistrements de suite referment tous les deux.
 */
function useCloseOnSave(form: RefObject<HTMLFormElement | null>, saved: boolean, state: FormState) {
  useEffect(() => {
    const details = form.current?.closest('details');
    if (saved && details) details.open = false;
  }, [form, saved, state]);
}

export function Submit({
  children,
  variant = 'primary',
  className,
  pending: forced,
}: {
  children: ReactNode;
  variant?: 'primary' | 'ghost';
  className?: string;
  /** État d'envoi fourni par `useKeptForm` (sinon lu dans le formulaire parent). */
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = forced ?? status.pending;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={cn(
        'relative',
        variant === 'primary' ? primaryButtonClass : ghostButtonClass,
        className,
      )}
    >
      {/* Le libellé garde sa place pendant l'envoi : pas de saut de mise en page. */}
      <span className={pending ? 'opacity-0' : undefined}>{children}</span>
      {pending && (
        <span
          aria-hidden
          className="absolute size-4 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      )}
    </button>
  );
}

function Feedback({ state, success }: { state: FormState; success?: string }) {
  if (state?.error)
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  if (state?.password)
    return (
      <div role="status" className="border border-line p-5 text-sm text-ink">
        <p className="text-mute">Mot de passe provisoire — affiché une seule fois :</p>
        <code className="mt-2 block select-all font-mono text-lg tracking-wider text-accent">
          {state.password}
        </code>
        <p className="mt-2 text-xs text-mute">
          Transmets-le en privé avec son nom et prénom ; il devra être changé à la première
          connexion.
        </p>
      </div>
    );
  if (state?.ok && success)
    return (
      <p role="status" className="text-sm text-ok">
        {success}
      </p>
    );
  return null;
}

/** `secondary` : bouton discret quand la connexion Discord est proposée au-dessus. */
export function LoginForm({ secondary = false }: { secondary?: boolean }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={labelClass}>
        Nom et prénom
        <input
          key={state?.username}
          name="username"
          autoComplete="username"
          placeholder="ex. Léon Carter"
          required
          defaultValue={state?.username}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Mot de passe
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </label>
      <Feedback state={state} />
      <Submit variant={secondary ? 'ghost' : 'primary'} className="mt-2 w-full">
        Se connecter
      </Submit>
    </form>
  );
}

export function PasswordForm() {
  const [state, onSubmit, pending] = useKeptForm(changePassword);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={labelClass}>
        Nouveau mot de passe
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Confirmer
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          className={inputClass}
        />
      </label>
      <Feedback state={state} />
      <Submit pending={pending} className="mt-2 w-full">
        Enregistrer
      </Submit>
    </form>
  );
}

type GradeOption = { id: string; name: string };

type MemberValues = {
  id: string;
  rpName: string;
  gradeId: string | null;
  status: 'ACTIVE' | 'ABSENT' | 'LEFT';
  joinedAt: string;
  note: string;
  phone: string;
  gameId: string;
};

function GradeSelect({
  grades,
  value,
}: {
  grades: GradeOption[];
  value?: string | null | undefined;
}) {
  return (
    <select name="gradeId" defaultValue={value ?? ''} className={inputClass}>
      <option value="">— Aucun —</option>
      {grades.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Fiche d'un membre. À la création, son compte naît avec : il se connecte avec son nom RP et le
 * mot de passe provisoire affiché une fois (ADR 0017).
 */
export function MemberForm({ grades, member }: { grades: GradeOption[]; member?: MemberValues }) {
  const [state, onSubmit, pending] = useKeptForm(member ? updateMember : createMember);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if ((state?.ok || state?.password) && !member) form.current?.reset();
  }, [state, member]);
  useCloseOnSave(form, Boolean(member && state?.ok), state);
  return (
    <form ref={form} onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      {member && <input type="hidden" name="id" value={member.id} />}
      <label className={labelClass}>
        Nom et prénom
        <input
          name="rpName"
          required
          maxLength={80}
          defaultValue={member?.rpName}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Grade
        <GradeSelect grades={grades} value={member?.gradeId} />
      </label>
      <label className={labelClass}>
        Statut
        <select name="status" defaultValue={member?.status ?? 'ACTIVE'} className={inputClass}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Arrivée
        <DateTimeField
          name="joinedAt"
          withTime={false}
          required
          defaultValue={member?.joinedAt ?? new Date().toISOString().slice(0, 10)}
        />
      </label>
      <label className={labelClass}>
        Téléphone
        <input
          name="phone"
          maxLength={20}
          inputMode="tel"
          defaultValue={member?.phone}
          className={inputClass}
        />
      </label>
      <label className={labelClass}>
        Numéro d’identité
        <input name="gameId" maxLength={20} defaultValue={member?.gameId} className={inputClass} />
      </label>
      <label className={cn(labelClass, 'sm:col-span-2')}>
        Note
        <textarea
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={member?.note}
          className={textareaClass}
        />
      </label>
      <div className="flex flex-wrap items-center gap-4 pt-1 sm:col-span-2">
        <Submit pending={pending}>{member ? 'Enregistrer' : 'Ajouter le membre'}</Submit>
        <Feedback state={state} success={member ? 'Enregistré.' : 'Membre ajouté.'} />
      </div>
    </form>
  );
}

/** Compte d'un membre ajouté avant que chaque membre ait le sien : un clic suffit. */
export function MemberAccountForm({ memberId }: { memberId: string }) {
  const [state, onSubmit, pending] = useKeptForm(createMemberAccount);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <input type="hidden" name="memberId" value={memberId} />
      {!state?.password && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-mute">Pas encore de compte.</span>
          <Submit pending={pending} variant="ghost">
            Créer son compte
          </Submit>
        </div>
      )}
      <Feedback state={state} />
    </form>
  );
}

/** ID Discord du membre (clic droit sur son profil, « Copier l’identifiant »). */
export function DiscordUserForm({ memberId, value }: { memberId: string; value: string | null }) {
  const [state, onSubmit, pending] = useKeptForm(setDiscordUser);
  const form = useRef<HTMLFormElement>(null);
  useCloseOnSave(form, Boolean(state?.ok), state);
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="memberId" value={memberId} />
      <div className="flex flex-wrap items-end gap-3">
        <label className={cn(labelClass, 'min-w-0 flex-1 sm:max-w-xs')}>
          ID Discord
          <input
            name="discordUserId"
            inputMode="numeric"
            maxLength={20}
            autoComplete="off"
            placeholder="17 à 20 chiffres"
            defaultValue={value ?? ''}
            className={cn(inputClass, 'tabular-nums')}
          />
        </label>
        <Submit pending={pending} variant="ghost">
          Enregistrer
        </Submit>
      </div>
      <Feedback state={state} success="Discord enregistré." />
    </form>
  );
}

export function ResetPasswordForm({ accountId }: { accountId: string }) {
  const [state, action] = useActionState(resetAccountPassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={accountId} />
      {/* Bouton discret, au même niveau que « Enregistrer » et « Supprimer ». */}
      <Submit
        variant="ghost"
        className="h-10 border-0 px-2 text-[0.72rem] tracking-[0.18em] underline decoration-line underline-offset-[6px] hover:decoration-ink"
      >
        Nouveau mot de passe
      </Submit>
      <Feedback state={state} />
    </form>
  );
}

export function GradeCreateForm() {
  const [state, onSubmit, pending] = useKeptForm(createGrade);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} onSubmit={onSubmit} className="flex flex-wrap items-end gap-3">
      <label className={cn(labelClass, 'min-w-0 flex-1 sm:max-w-xs')}>
        Nouveau grade
        <input name="name" required maxLength={40} className={inputClass} />
      </label>
      <Submit pending={pending} variant="ghost">
        Ajouter
      </Submit>
      <Feedback state={state} />
    </form>
  );
}
