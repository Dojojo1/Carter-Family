'use client';

import { useActionState, useEffect, useRef, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import {
  changePassword,
  createAccount,
  createGrade,
  createMember,
  login,
  resetAccountPassword,
  updateMember,
  type FormState,
} from '@/app/gestion/actions';
import { cn } from '@/utils/cn';
import {
  ghostButtonClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  STATUS_LABELS,
  textareaClass,
} from './styles';

export function Submit({
  children,
  variant = 'primary',
  className,
}: {
  children: ReactNode;
  variant?: 'primary' | 'ghost';
  className?: string;
}) {
  const { pending } = useFormStatus();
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
      <p role="alert" className="rounded-[10px] bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200">
        {state.error}
      </p>
    );
  if (state?.password)
    return (
      <div role="status" className="rounded-[10px] bg-or/10 p-4 text-sm text-ivoire">
        <p className="text-ivoire/70">Mot de passe provisoire — affiché une seule fois :</p>
        <code className="mt-2 block select-all font-mono text-lg tracking-wider text-or">
          {state.password}
        </code>
        <p className="mt-2 text-xs text-ivoire/50">
          Transmets-le en privé ; il devra être changé à la première connexion.
        </p>
      </div>
    );
  if (state?.ok && success)
    return (
      <p role="status" className="text-sm text-emerald-300/90">
        {success}
      </p>
    );
  return null;
}

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={labelClass}>
        Identifiant
        <input
          key={state?.username}
          name="username"
          autoComplete="username"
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
      <Submit className="mt-2 w-full">Se connecter</Submit>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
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
      <Submit className="mt-2 w-full">Enregistrer</Submit>
    </form>
  );
}

type GradeOption = { id: string; name: string };

export type MemberValues = {
  id: string;
  rpName: string;
  gradeId: string | null;
  status: 'ACTIVE' | 'ABSENT' | 'LEFT';
  joinedAt: string;
  note: string;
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

export function MemberForm({ grades, member }: { grades: GradeOption[]; member?: MemberValues }) {
  const [state, action] = useActionState(member ? updateMember : createMember, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && !member) form.current?.reset();
  }, [state, member]);
  return (
    <form ref={form} action={action} className="grid gap-4 sm:grid-cols-2">
      {member && <input type="hidden" name="id" value={member.id} />}
      <label className={labelClass}>
        Nom RP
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
        <input
          name="joinedAt"
          type="date"
          required
          defaultValue={member?.joinedAt ?? new Date().toISOString().slice(0, 10)}
          className={inputClass}
        />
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
        <Submit>{member ? 'Enregistrer' : 'Ajouter le membre'}</Submit>
        <Feedback state={state} success={member ? 'Enregistré.' : 'Membre ajouté.'} />
      </div>
    </form>
  );
}

export function AccountCreateForm({ grades }: { grades: GradeOption[] }) {
  const [state, action] = useActionState(createAccount, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Identifiant
          <input name="username" required autoComplete="off" className={inputClass} />
        </label>
        <label className={labelClass}>
          Grade
          <GradeSelect grades={grades} />
        </label>
      </div>
      <Feedback state={state} />
      <div>
        <Submit>Créer le compte</Submit>
      </div>
    </form>
  );
}

export function ResetPasswordForm({ accountId }: { accountId: string }) {
  const [state, action] = useActionState(resetAccountPassword, undefined);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={accountId} />
      <Submit variant="ghost" className="h-10 px-3.5 text-xs">
        Nouveau mot de passe
      </Submit>
      <Feedback state={state} />
    </form>
  );
}

export function GradeCreateForm() {
  const [state, action] = useActionState(createGrade, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="flex flex-wrap items-end gap-3">
      <label className={cn(labelClass, 'min-w-0 flex-1 sm:max-w-xs')}>
        Nouveau grade
        <input name="name" required maxLength={40} className={inputClass} />
      </label>
      <Submit variant="ghost">Ajouter</Submit>
      <Feedback state={state} />
    </form>
  );
}
