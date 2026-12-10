import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '@/components/gestion/Panel';
import { RearmBoot } from '@/components/gestion/GestionBoot';
import { LoginForm } from '@/components/gestion/forms';
import { currentAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Connexion', robots: { index: false } };

export default async function LoginPage() {
  if (await currentAccount()) redirect('/gestion');
  return (
    <AuthPanel title="Connexion">
      <RearmBoot />
      <LoginForm />
    </AuthPanel>
  );
}
