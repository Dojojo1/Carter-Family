import type { Metadata } from 'next';
import { Empty } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { Section } from '@/components/gestion/Panel';
import { PersonalSpace } from '@/components/gestion/PersonalSpace';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Mon espace' };

export default async function MySpacePage() {
  const account = await requireAccount();
  if (account.memberId) return <PersonalSpace memberId={account.memberId} viewer={account} />;
  return (
    <>
      <PageTitle title="Mon espace" />
      <Section title="Pas encore de fiche" clock>
        <Empty>
          Ton compte n’a pas de fiche membre. Connecte-toi avec Discord, ou demande à un chef de
          t’ajouter dans « Membres ».
        </Empty>
      </Section>
    </>
  );
}
