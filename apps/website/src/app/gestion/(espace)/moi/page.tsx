import type { Metadata } from 'next';
import { Empty } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { PersonalSpace } from '@/components/gestion/PersonalSpace';
import { managementBanners } from '@/config/assets';
import { requireAccount } from '@/server/session';

export const metadata: Metadata = { title: 'Mon espace' };

export default async function MySpacePage() {
  const account = await requireAccount();
  if (account.memberId) return <PersonalSpace memberId={account.memberId} viewer={account} />;
  return (
    <>
      <PageHero photos={[managementBanners.conseil]} title="Mon espace" />
      <Section title="Pas encore de personnage">
        <Empty>
          Ton compte n’est relié à aucun membre. Un chef peut le faire dans « Le conseil des Accès
          », à côté de ton compte.
        </Empty>
      </Section>
    </>
  );
}
