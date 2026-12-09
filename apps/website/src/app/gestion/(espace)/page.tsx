import Image from 'next/image';
import Link from 'next/link';
import { Empty, Stat, StatGrid } from '@/components/gestion/bits';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { linkClass, primaryButtonClass } from '@/components/gestion/styles';
import { CATEGORY_LABELS, count, dollars } from '@/config/management-labels';
import { loadDashboard } from '@/server/dashboard';
import { requireAccount } from '@/server/session';
import { formatDay } from '@/server/week';
import { cn } from '@/utils/cn';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

const dayNumber = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit' });
const monthShort = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', month: 'short' });
const hour = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});
const kilo = (value: number) =>
  Math.abs(value) >= 1000 ? `${count(Math.round(value / 1000))} k$` : dollars(value);

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const d = await loadDashboard(account);
  const late = d.quotas.set - d.quotas.held;

  return (
    <>
      {refus && (
        <p role="alert" className="text-sm text-danger">
          Ton grade n’a pas accès à cette partie. Un responsable peut cocher l’autorisation dans le
          Conseil.
        </p>
      )}

      <PageHero
        title={
          <span>
            Bonsoir,
            <br />
            <i className="text-mute">{account.username}.</i>
          </span>
        }
        action={
          <>
            <Link href="/gestion/activites" className={primaryButtonClass}>
              Noter une action
            </Link>
            {d.can.stock && (
              <Link href="/gestion/stock" className={linkClass}>
                Noter un mouvement
              </Link>
            )}
          </>
        }
        aside={
          <figure className="hidden w-[440px] xl:block 2xl:w-[520px]">
            <Image
              src={`${BASE}/images/carter/g03.webp`}
              alt="La famille réunie"
              width={1040}
              height={680}
              priority
              className="gestion-photo h-[340px] w-full object-cover"
            />
            <figcaption className="mt-3 text-right text-[0.68rem] uppercase tracking-[0.2em] text-mute">
              Semaine du {formatDay(d.week.start)}
            </figcaption>
          </figure>
        }
      >
        La semaine se ferme dimanche à minuit, dans {d.closesIn.days} j {d.closesIn.hours} h.
        {d.myMissing.length > 0 && ` Ton quota (${d.myMissing.join(', ')}) n’est pas fait.`}
      </PageHero>

      <StatGrid>
        <Stat label="Actions notées" value={count(d.weekActions)} note="Cette semaine" />
        <Stat
          label="Quotas tenus"
          value={d.quotas.set ? `${d.quotas.held} / ${d.quotas.set}` : '—'}
          note={
            d.quotas.set ? `${late} membre${late > 1 ? 's' : ''} en retard` : 'Aucun quota fixé'
          }
        />
      </StatGrid>

      <div className="grid gap-14 xl:grid-cols-3">
        {d.can.stock && (
          <Section
            title="Marchandise"
            action={
              <Link href="/gestion/stock" className={linkClass}>
                Tout le stock
              </Link>
            }
          >
            {d.goods.length === 0 ? (
              <Empty>Rien en stock pour l’instant. Les registres Discord le rempliront.</Empty>
            ) : (
              <ul className="-mt-6">
                {d.goods.map((g) => (
                  <li
                    key={g.id}
                    className="flex items-baseline justify-between gap-4 border-b border-line py-4"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[1.02rem]">{g.name}</span>
                      <span className="block text-[0.82rem] text-mute">
                        {CATEGORY_LABELS[g.category as keyof typeof CATEGORY_LABELS]} ·{' '}
                        {g.places > 1 ? `${g.places} entrepôts` : '1 entrepôt'}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'flex shrink-0 items-baseline gap-2 font-didone text-[1.75rem] leading-none',
                        g.level === 'urgent' && 'text-danger',
                      )}
                    >
                      {count(g.quantity)}
                      {g.level === 'urgent' && (
                        <span className="font-gestion text-[0.66rem] uppercase tracking-[0.18em]">
                          urgent
                        </span>
                      )}
                      {g.level === 'high' && (
                        <span className="font-gestion text-[0.66rem] uppercase tracking-[0.18em] text-mute">
                          trop
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}

        <Section
          title="Classement"
          action={
            <Link href="/gestion/semaine" className={linkClass}>
              Détails
            </Link>
          }
        >
          {d.ranking.every((r) => r.gains === 0) ? (
            <Empty>Personne n’a encore déclaré de gain cette semaine.</Empty>
          ) : (
            <ol className="-mt-6">
              {d.ranking.map((r, i) => (
                <li
                  key={r.id}
                  className="grid grid-cols-[2.4rem_minmax(0,1fr)_auto] items-baseline border-b border-line py-4"
                >
                  <i
                    className={cn('font-didone text-[1.6rem]', i === 0 ? 'text-ink' : 'text-mute')}
                  >
                    {i + 1}
                  </i>
                  <span className="truncate text-[1.02rem]">{r.name}</span>
                  <span className="font-didone text-[1.35rem]">{kilo(r.gains)}</span>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section
          title="Agenda"
          action={
            <Link href="/gestion/agenda" className={linkClass}>
              Ajouter
            </Link>
          }
        >
          {d.agenda.length === 0 ? (
            <Empty>Aucun rendez-vous à venir.</Empty>
          ) : (
            <ul className="-mt-6">
              {d.agenda.map((e) => (
                <li
                  key={e.id}
                  className="grid grid-cols-[4.2rem_minmax(0,1fr)] border-b border-line py-4"
                >
                  <span className="font-didone text-[2.1rem] leading-none">
                    {dayNumber.format(e.next)}
                    <span className="mt-1 block font-gestion text-[0.66rem] uppercase tracking-[0.2em] text-mute">
                      {monthShort.format(e.next).replace('.', '')}
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[1.02rem]">{e.title}</span>
                    <span className="block truncate text-[0.82rem] text-mute">
                      {hour.format(e.next)}
                      {e.description && ` · ${e.description}`}
                      {e.scope === 'FAMILY' ? ' · famille' : ' · perso'}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
