import type { Metadata } from 'next';
import { AuthPanel } from '@/components/gestion/Panel';
import { PasswordForm } from '@/components/gestion/forms';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Mot de passe', robots: { index: false } };

export default async function PasswordPage() {
  const account = await requireAccount(undefined, { allowPasswordChange: true });
  return (
    <AuthPanel title="Mot de passe">
      {account.mustChangePassword && (
        <p className="mb-6 text-sm text-ivoire/60">
          Choisis ton propre mot de passe avant de continuer (10 caractères minimum).
        </p>
      )}
      <PasswordForm />
    </AuthPanel>
  );
}
