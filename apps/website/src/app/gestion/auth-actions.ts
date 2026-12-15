'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { field, firstIssue } from '@/server/form-data';
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from '@/server/login-throttle';
import { hashPassword, verifyPassword } from '@/server/password';
import {
  closeSession,
  isAccessRevoked,
  openSession,
  requireAccount,
  requireDatabase,
} from '@/server/session';
import { usernameSchema } from '@/server/username';

const newPassword = z.string().min(10, 'Mot de passe : 10 caractères minimum.').max(200);

// Empreinte factice : même durée de vérification que l'identifiant existe ou non.
const DUMMY_HASH = hashPassword('carter-family-dummy-password');

export async function login(_state: FormState, formData: FormData): Promise<FormState> {
  const name = usernameSchema.safeParse(field(formData, 'username'));
  const password = field(formData, 'password');
  // L'identifiant saisi est renvoyé pour ne pas vider le champ après un refus.
  const refusal = {
    error: 'Nom ou mot de passe incorrect.',
    username: field(formData, 'username').slice(0, 80),
  };
  if (!name.success || !password) return refusal;
  if (isLoginBlocked(name.data))
    return { ...refusal, error: 'Trop d’essais. Réessaie dans 15 minutes.' };

  const account = await requireDatabase().account.findUnique({ where: { username: name.data } });
  const valid = await verifyPassword(password, account?.passwordHash ?? (await DUMMY_HASH));
  if (!account || !valid) {
    recordLoginFailure(name.data);
    return refusal;
  }
  clearLoginFailures(name.data);
  if (isAccessRevoked(account))
    return {
      ...refusal,
      error: 'Accès retiré : ton rôle Discord ne donne plus accès à la gestion.',
    };
  await openSession(account.id);
  redirect(account.mustChangePassword ? '/gestion/mot-de-passe' : '/gestion');
}

export async function logout() {
  await closeSession();
  redirect('/gestion/connexion');
}

export async function changePassword(_state: FormState, formData: FormData): Promise<FormState> {
  const account = await requireAccount(undefined, { allowPasswordChange: true });
  const parsed = newPassword.safeParse(field(formData, 'password'));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (parsed.data !== field(formData, 'confirm'))
    return { error: 'Les deux mots de passe ne correspondent pas.' };
  await requireDatabase().account.update({
    where: { id: account.id },
    data: { passwordHash: await hashPassword(parsed.data), mustChangePassword: false },
  });
  redirect('/gestion');
}
