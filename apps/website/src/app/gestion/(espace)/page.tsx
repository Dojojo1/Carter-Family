import Image from 'next/image';
import Link from 'next/link';
import { Empty, Table } from '@/components/gestion/bits';
import { Icon, type IconName } from '@/components/gestion/Icon';
import { PageHero } from '@/components/gestion/PageHero';
import { Section } from '@/components/gestion/Panel';
import { ghostButtonClass, linkClass, primaryButtonClass } from '@/components/gestion/styles';
import { count } from '@/config/management-labels';
import { loadDashboard, loadTeamWeek } from '@/server/dashboard';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { formatDay } from '@/server/week';
import { Cell, QuotaCell } from '@/components/gestion/WeekCells';
import { WeekRing } from '@/components/gestion/WeekRing';
import { cn } from '@/utils/cn';

const dayNumber = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit' });
const monthShort = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', month: 'short' });
const hour = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});
const weekday = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long' });
const WEEK_HOURS = 7 * 24;
/** Les deux cadres du bas défilent en eux-mêmes : la page tient dans l'écran (globals.css). */
const HOME_SCROLL = 'g-home-scroll';

/** Message vide de l'accueil : centré dans son cadre, qui remplit l'écran sur grand écran. */
function HomeEmpty({ icon, children }: { icon: IconName; children: string }) {
  return (
    <div className="grid h-full min-h-32 place-items-center text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-white/[0.04] text-or/70 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
          <Icon name={icon} className="size-5" />
        </span>
        <Empty>{children}</Empty>
      </div>
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const [d, team] = await Promise.all([loadDashboard(account), loadTeamWeek(requireDatabase())]);
  const late = d.quotas.set - d.quotas.held;
  const hoursLeft = d.closesIn.days * 24 + d.closesIn.hours;
  const today = weekday.format(new Date());

  return (
    <>
      {refus && (
        <p role="alert" className="text-sm text-danger">
          Ton grade n’a pas accès à cette partie. Un responsable peut cocher l’autorisation dans le
          Conseil.
        </p>
      )}

      <PageHero
        compact
        title={
          <span>
            Bonsoir, <i className="text-mute">{account.username}.</i>
          </span>
        }
        action={
          <>
            <Link href="/gestion/activites" className={primaryButtonClass}>
              Noter une action
            </Link>
            {can(account, 'stock.view') && (
              <Link href="/gestion/stock" className={ghostButtonClass}>
                Noter un mouvement
              </Link>
            )}
          </>
        }
        aside={
          <div className="g-hero-aside flex items-center justify-center gap-8">
            <WeekRing
              small
              label="Actions notées"
              value={count(d.weekActions)}
              progress={1 - hoursLeft / WEEK_HOURS}
            >
              <p className="text-[0.8rem] text-mute">
                <span className="capitalize">{today}</span> ·{' '}
                <span className="text-ink">{7 - d.closesIn.days} jours sur 7</span>
              </p>
              <p className="mt-2 font-console text-[0.62rem] uppercase tracking-[0.16em] text-mute">
                {d.quotas.set
                  ? `Quotas ${d.quotas.held} / ${d.quotas.set}${late ? ` · ${late} en retard` : ''}`
                  : 'Aucun quota fixé'}
              </p>
            </WeekRing>
            <figure className="hidden w-[17.5rem] xl:block 2xl:w-[21.25rem]">
              <Image
                src="/images/carter/g03.webp"
                alt="La famille réunie"
                width={1040}
                height={680}
                priority
                className="gestion-photo h-[11.875rem] w-full rounded-[0.625rem] object-cover outline outline-1 -outline-offset-1 outline-white/10"
              />
              <figcaption className="mt-3 text-right text-[0.68rem] uppercase tracking-[0.2em] text-mute">
                Semaine du {formatDay(d.week.start)}
              </figcaption>
            </figure>
          </div>
        }
      >
        La semaine se ferme dimanche à minuit, dans {d.closesIn.days} j {d.closesIn.hours} h.
        {d.myMissing.length > 0 && ` Ton quota (${d.myMissing.join(', ')}) n’est pas fait.`}
      </PageHero>

      <div className="g-home-fill grid gap-5 xl:grid-cols-3">
        <Section
          title="Quotas de la semaine"
          fill
          className="xl:col-span-2"
          action={
            <Link href="/gestion/semaine" className={linkClass}>
              Détails
            </Link>
          }
        >
          {team.length === 0 ? (
            <HomeEmpty icon="users">Aucun membre pour l’instant.</HomeEmpty>
          ) : (
            <Table
              dense
              minWidth={620}
              scrollClass={HOME_SCROLL}
              head={['#', 'Membre', 'Actions', 'Labo', 'Récolte', 'Vente', 'Braquage', 'Gains']}
            >
              {team.map((m, i) => (
                <tr key={m.id}>
                  <td className={cn('w-8 tabular-nums', i === 0 ? 'text-ink' : 'text-mute')}>
                    {i + 1}
                  </td>
                  <th scope="row" className="text-left">
                    <span className="block text-ink">{m.name}</span>
                    {m.quota && (
                      <span
                        className={cn(
                          'block text-[0.74rem]',
                          m.quota === 'held'
                            ? 'text-ok'
                            : m.quota === 'late'
                              ? 'text-danger'
                              : 'text-mute',
                        )}
                      >
                        {m.quota === 'held'
                          ? 'quota fait'
                          : m.quota === 'late'
                            ? 'quota en retard'
                            : 'absent'}
                      </span>
                    )}
                  </th>
                  <QuotaCell value={m.actions} target={m.targets.actions} />
                  <QuotaCell value={m.labs} target={m.targets.labs} />
                  <QuotaCell value={m.harvest} target={m.targets.harvest} />
                  <QuotaCell value={m.drugSales} target={m.targets.drugSales} />
                  <Cell value={m.heists} />
                  <Cell value={m.gains} money />
                </tr>
              ))}
            </Table>
          )}
        </Section>

        <Section
          title="Agenda"
          fill
          action={
            <Link href="/gestion/agenda" className={linkClass}>
              Ajouter
            </Link>
          }
        >
          {d.agenda.length === 0 ? (
            <HomeEmpty icon="calendar">Aucun rendez-vous à venir.</HomeEmpty>
          ) : (
            <ul className={cn('-mt-6 overflow-y-auto pr-2', HOME_SCROLL)}>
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
