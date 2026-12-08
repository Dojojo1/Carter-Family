import Link from 'next/link';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';

export default async function ManagementHomePage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const prisma = requireDatabase();
  const [activeMembers, accounts] = await Promise.all([
    can(account, 'members.view') ? prisma.member.count({ where: { status: 'ACTIVE' } }) : null,
    can(account, 'accounts.manage') ? prisma.account.count() : null,
  ]);

  return (
    <>
      <div>
        <p className="eyebrow text-or">Espace de gestion</p>
        <h1 className="mt-2 font-display text-4xl">Bienvenue, {account.username}</h1>
      </div>
      {refus && (
        <p role="alert" className="border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">
          Ton grade n’a pas accès à cette partie.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {activeMembers !== null && (
          <Card href="/gestion/membres" title="Membres" value={`${activeMembers} actifs`} />
        )}
        {accounts !== null && (
          <Card href="/gestion/comptes" title="Comptes" value={`${accounts} comptes`} />
        )}
        {can(account, 'permissions.manage') && (
          <Card href="/gestion/autorisations" title="Autorisations" value="Grades et droits" />
        )}
      </div>
    </>
  );
}

function Card({ href, title, value }: { href: string; title: string; value: string }) {
  return (
    <Link
      href={href}
      className="border border-ivoire/10 bg-anthracite/40 p-6 transition-colors hover:border-or/50"
    >
      <p className="text-xs uppercase tracking-[0.25em] text-ivoire/50">{title}</p>
      <p className="mt-3 font-display text-2xl">{value}</p>
    </Link>
  );
}
