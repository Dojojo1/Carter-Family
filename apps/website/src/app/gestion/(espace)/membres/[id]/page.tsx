import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { PersonalSpace } from '@/components/gestion/PersonalSpace';
import { can } from '@/server/permissions';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Espace perso' };

/** Espace perso d'un autre membre : réservé au droit « Voir les espaces perso ». */
export default async function MemberSpacePage({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireAccount();
  const { id } = await params;
  if (!/^[a-z0-9]{1,64}$/i.test(id)) notFound();
  if (account.memberId === id) redirect('/gestion/moi');
  if (!can(account, 'personal.viewAll')) redirect('/gestion?refus=1');
  return <PersonalSpace memberId={id} viewer={account} />;
}
