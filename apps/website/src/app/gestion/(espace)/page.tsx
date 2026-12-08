import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/gestion/Icon';
import { PageHero } from '@/components/gestion/PageHero';
import { managementBanners } from '@/config/assets';
import { Section, surfaceClass } from '@/components/gestion/Panel';
import { STATUS_DOT, STATUS_LABELS } from '@/components/gestion/styles';
import { loadDashboard } from '@/server/dashboard';
import { requireAccount } from '@/server/session';
import { cn } from '@/utils/cn';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const { cards, recent, distribution, total, statusCounts } = await loadDashboard(account);

  return (
    <>
      <PageHero
        photos={Object.values(managementBanners)}
        title={
          <>
            <span className="font-normal text-ivoire/85">Bienvenue,</span>{' '}
            <span className="font-semibold text-ivoire">{account.username}</span>
          </>
        }
        badge={account.isOwner ? <Icon name="crown" filled className="size-8 text-or" /> : null}
      >
        Panneau de gestion de la Carter Family.
      </PageHero>

      {refus && (
        <p role="alert" className="rounded-2xl bg-red-400/10 px-5 py-4 text-sm text-red-200">
          Ton grade n’a pas accès à cette partie. Un responsable peut cocher l’autorisation dans «
          Le conseil des Accès ».
        </p>
      )}

      {cards.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className={cn(
                surfaceClass,
                'group relative isolate flex items-center gap-5 overflow-hidden p-5 transition-[scale] duration-150 active:scale-[0.98]',
              )}
            >
              <Image
                src={card.photo.src}
                alt=""
                fill
                loading="eager"
                sizes="(min-width: 1280px) 15vw, 45vw"
                className="-z-10 object-cover opacity-35 transition-[opacity] duration-300 [mask-image:linear-gradient(90deg,transparent_45%,black_95%)] group-hover:opacity-55"
                style={{ objectPosition: card.photo.focus }}
              />
              <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-[#241f16] text-or shadow-[inset_0_0_0_1px_rgba(184,154,86,0.12)]">
                <Icon name={card.icon} className="size-7" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-display text-lg text-ivoire/85">{card.label}</span>
                <span className="mt-0.5 font-display text-4xl leading-none text-ivoire [font-variant-numeric:lining-nums_tabular-nums]">
                  {card.value}
                </span>
                <span
                  className={cn(
                    'mt-2 whitespace-nowrap text-sm',
                    card.trend ? 'text-emerald-400' : 'text-ivoire/45',
                  )}
                >
                  {card.trend && <span aria-hidden>▲ </span>}
                  {card.note}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Section
          title="Activité récente"
          action={
            statusCounts && (
              <Link
                href="/gestion/membres"
                className="flex items-center gap-1.5 text-sm text-or transition-[color] duration-150 hover:text-[#d4bd84]"
              >
                Voir tout <Icon name="arrow" className="size-4" />
              </Link>
            )
          }
        >
          {recent.length === 0 ? (
            <p className="text-sm text-ivoire/50">
              Rien pour l’instant. Les ajouts de membres et de comptes apparaîtront ici.
            </p>
          ) : (
            <ul className="-mx-2 flex flex-col divide-y divide-ivoire/[0.07]">
              {recent.map((item, i) => (
                <li key={i}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-4 rounded-[10px] px-2 py-3.5 transition-[background-color] duration-150 hover:bg-ivoire/[0.03]"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-[10px] bg-[#241f16] text-or shadow-[inset_0_0_0_1px_rgba(184,154,86,0.12)]">
                      <Icon name={item.icon} className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg leading-snug text-ivoire">
                        {item.title}
                      </span>
                      <span className="block truncate text-sm text-ivoire/55">{item.text}</span>
                    </span>
                    <span className="shrink-0 text-sm text-ivoire/45">{item.ago}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>

        {statusCounts && (
          <Section title="Répartition par grade">
            {total === 0 ? (
              <p className="text-sm text-ivoire/50">Aucun membre pour l’instant.</p>
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
                <Donut parts={distribution} total={total} />
                <ul className="flex w-full flex-col gap-3">
                  {distribution.map((part) => (
                    <li key={part.name} className="flex items-center gap-3 text-sm">
                      <span
                        aria-hidden
                        className="size-3 shrink-0 rounded-[3px]"
                        style={{ background: part.color }}
                      />
                      <span className="flex-1 text-ivoire/75">{part.name}</span>
                      <span className="tabular-nums text-ivoire">
                        {Math.round((part.count / total) * 100)} %
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-ivoire/[0.06] pt-5 text-xs text-ivoire/55">
              {statusCounts.map(({ status, count }) => (
                <span key={status} className="flex items-center gap-2">
                  <span aria-hidden className={`size-1.5 rounded-full ${STATUS_DOT[status]}`} />
                  {STATUS_LABELS[status]}
                  <span className="tabular-nums text-ivoire">{count}</span>
                </span>
              ))}
            </div>
          </Section>
        )}
      </div>
    </>
  );
}

/** Anneau SVG : une part par grade, total au centre. */
function Donut({
  parts,
  total,
}: {
  parts: { name: string; count: number; color: string }[];
  total: number;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const segments = parts.reduce<{ part: (typeof parts)[number]; start: number }[]>((list, part) => {
    const previous = list.at(-1);
    const start = previous ? previous.start + (previous.part.count / total) * circumference : 0;
    return [...list, { part, start }];
  }, []);
  return (
    <div className="relative size-44 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="rgba(231,224,210,0.06)"
          strokeWidth="11"
        />
        {segments.map(({ part, start }) => {
          const length = (part.count / total) * circumference;
          return (
            <circle
              key={part.name}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={part.color}
              strokeWidth="11"
              strokeDasharray={`${Math.max(length - (parts.length > 1 ? 1 : 0), 0)} ${circumference}`}
              strokeDashoffset={-start}
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="font-display text-4xl [font-variant-numeric:lining-nums_tabular-nums]">
            {total}
          </p>
          <p className="text-xs text-ivoire/50">membres</p>
        </div>
      </div>
    </div>
  );
}
