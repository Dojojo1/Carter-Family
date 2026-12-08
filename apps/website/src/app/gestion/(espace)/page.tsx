import Link from 'next/link';
import { Icon, type IconName } from '@/components/gestion/Icon';
import { PageHeader, surfaceClass } from '@/components/gestion/Panel';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { cn } from '@/utils/cn';

export default async function ManagementHomePage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const prisma = requireDatabase();
  const seeMembers = can(account, 'members.view');
  const [active, absent, accounts, grades] = await Promise.all([
    seeMembers ? prisma.member.count({ where: { status: 'ACTIVE' } }) : null,
    seeMembers ? prisma.member.count({ where: { status: 'ABSENT' } }) : null,
    can(account, 'accounts.manage') ? prisma.account.count() : null,
    can(account, 'permissions.manage') ? prisma.grade.count() : null,
  ]);

  const cards: { href: string; icon: IconName; label: string; value: number; unit: string }[] = [];
  if (active !== null)
    cards.push({
      href: '/gestion/membres',
      icon: 'users',
      label: 'Membres actifs',
      value: active,
      unit: 'membres',
    });
  if (absent !== null)
    cards.push({
      href: '/gestion/membres',
      icon: 'users',
      label: 'Absents',
      value: absent,
      unit: 'membres',
    });
  if (accounts !== null)
    cards.push({
      href: '/gestion/comptes',
      icon: 'key',
      label: 'Comptes',
      value: accounts,
      unit: 'accès',
    });
  if (grades !== null)
    cards.push({
      href: '/gestion/autorisations',
      icon: 'shield',
      label: 'Grades',
      value: grades,
      unit: 'grades',
    });

  return (
    <>
      <PageHeader eyebrow="Accueil" title={`Bonjour, ${account.username}`}>
        La famille avant tout. Voici l’essentiel de l’espace de gestion.
      </PageHeader>

      {refus && (
        <p role="alert" className="rounded-2xl bg-red-400/10 px-5 py-4 text-sm text-red-200">
          Ton grade n’a pas accès à cette partie. Demande à un responsable de cocher l’autorisation.
        </p>
      )}

      {cards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={cn(
                surfaceClass,
                'group flex flex-col gap-6 p-5 transition-[background-color,scale] duration-150 hover:bg-anthracite active:scale-[0.98]',
              )}
            >
              <div className="flex items-center justify-between text-ivoire/45">
                <span className="text-xs uppercase tracking-[0.2em]">{card.label}</span>
                <span className="grid size-9 place-items-center rounded-[10px] bg-ivoire/[0.04] text-or">
                  <Icon name={card.icon} />
                </span>
              </div>
              <p className="font-display text-5xl leading-none tabular-nums [font-variant-numeric:lining-nums_tabular-nums]">
                {card.value}
                <span className="ml-2 font-sans text-sm text-ivoire/40">{card.unit}</span>
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className={cn(surfaceClass, 'p-6 text-sm text-ivoire/55')}>
          Ton grade n’a encore accès à aucune partie. Un responsable peut te donner des droits dans
          « Autorisations ».
        </p>
      )}
    </>
  );
}
