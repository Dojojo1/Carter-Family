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

const short = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  day: '2-digit',
  month: '2-digit',
});
const dayNumber = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit' });
const monthShort = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', month: 'short' });
const hour = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
});
const kilo = (value: number) =>
  Math.abs(value) >= 1000 ? `${count(Math.round(value / 1000))} k$` : dollars(value);

function Portrait({ avatarId, name }: { avatarId: string | null; name: string }) {
  return avatarId ? (
    <Image
      src={`${BASE}/api/images/${avatarId}`}
      alt=""
      width={116}
      height={144}
      unoptimized
      className="gestion-photo h-[72px] w-[58px] object-cover"
    />
  ) : (
    <span
      aria-hidden
      className="grid h-[72px] w-[58px] place-items-center border border-line font-didone text-2xl text-mute"
    >
      {name.slice(0, 1)}
    </span>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ refus?: string }>;
}) {
  const account = await requireAccount();
  const { refus } = await searchParams;
  const d = await loadDashboard(account);
  const gapCount = d.gaps.length;
  const history = d.money?.history ?? [];
  const peak = Math.max(1, ...history.map((h) => Math.abs(h.profit)));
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
              Déclarer une affaire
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
        La semaine se ferme dimanche à minuit, dans {d.closesIn.days} j {d.closesIn.hours} h.{' '}
        {gapCount > 0 ? (
          <>
            <span className="text-danger">
              {gapCount === 1 ? 'Un compte' : `${count(gapCount)} comptes`}
            </span>{' '}
            {gapCount > 1 ? 'ne tombent' : 'ne tombe'} pas juste.
          </>
        ) : (
          'Tous les comptes tombent juste.'
        )}
        {d.myMissing.length > 0 && ` Ton quota (${d.myMissing.join(', ')}) n’est pas fait.`}
        {gapCount === 0 && d.myMissing.length === 0 && (
          <strong className="text-ink"> Tout est en ordre.</strong>
        )}
      </PageHero>

      <StatGrid>
        {d.money && (
          <Stat
            label="Bénéfice de la semaine"
            value={dollars(d.money.profit)}
            note={
              d.money.change === null
                ? 'Rien à comparer la semaine passée'
                : `${d.money.change >= 0 ? '+' : '−'}${Math.abs(d.money.change)} % sur la semaine passée`
            }
          />
        )}
        {d.money && <Stat label="Argent sale" value={dollars(d.money.dirty)} note="À blanchir" />}
        <Stat
          label={d.gapsScope === 'all' ? 'À justifier' : 'À justifier (toi)'}
          value={count(gapCount)}
          tone={gapCount ? 'bad' : undefined}
          note={
            gapCount
              ? `${count(d.gaps.reduce((s, g) => s + g.open, 0))} objets sans explication`
              : 'Rien en attente'
          }
        />
        <Stat
          label="Quotas tenus"
          value={d.quotas.set ? `${d.quotas.held} / ${d.quotas.set}` : '—'}
          note={
            d.quotas.set ? `${late} membre${late > 1 ? 's' : ''} en retard` : 'Aucun quota fixé'
          }
        />
      </StatGrid>

      <div className="grid gap-14 xl:grid-cols-[1.2fr_1fr_1fr]">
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
          title="À justifier"
          action={
            d.can.gaps ? (
              <Link href="/gestion/justifications" className={linkClass}>
                Tout voir
              </Link>
            ) : undefined
          }
        >
          {gapCount === 0 ? (
            <Empty>Tous les comptes tombent juste.</Empty>
          ) : (
            <ul className="-mt-6">
              {d.gaps.slice(0, 4).map((g) => (
                <li
                  key={g.key}
                  className="grid grid-cols-[58px_minmax(0,1fr)_auto] items-center gap-4 border-b border-line py-4"
                >
                  <Portrait avatarId={g.avatarId} name={g.who} />
                  <span className="min-w-0">
                    <span className="block truncate text-[1.02rem]">{g.who}</span>
                    <span className="block truncate text-[0.82rem] text-mute">
                      {g.item}
                      {g.asked && ' · explication demandée'}
                    </span>
                    {d.can.gaps && (
                      <Link
                        href="/gestion/justifications"
                        className={cn(linkClass, 'mt-2 inline-block')}
                      >
                        Traiter
                      </Link>
                    )}
                  </span>
                  <span className="font-didone text-[2rem] leading-none text-danger">
                    −{count(g.open)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section
          title="Classement"
          action={
            <Link href="/gestion/classement" className={linkClass}>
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
      </div>

      <div className="grid gap-14 xl:grid-cols-[2fr_1fr]">
        {d.money && (
          <Section
            title="La caisse, huit semaines"
            action={
              <Link href="/gestion/comptabilite" className={linkClass}>
                Comptabilité
              </Link>
            }
          >
            {history.every((h) => h.profit === 0) ? (
              <Empty>Aucun mouvement de caisse sur huit semaines.</Empty>
            ) : (
              <div
                role="img"
                aria-label="Bénéfice des huit dernières semaines"
                className="flex h-[230px] items-end gap-3 sm:gap-4"
              >
                {history.map((h, i) => {
                  const last = i === history.length - 1;
                  return (
                    <div
                      key={h.start.toISOString()}
                      className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2"
                    >
                      <span
                        className={cn(
                          'truncate text-center text-[0.72rem] tabular-nums',
                          last ? 'text-ink' : 'text-mute',
                        )}
                      >
                        {kilo(h.profit)}
                      </span>
                      <span
                        className={cn(
                          'block w-full transition-[background-color] duration-200',
                          h.profit < 0
                            ? 'bg-danger/70'
                            : last
                              ? 'bg-ink'
                              : 'bg-[#3a3a3a] hover:bg-[#4a4a4a]',
                        )}
                        style={{ height: `${Math.max(2, (Math.abs(h.profit) / peak) * 170)}px` }}
                      />
                      <span
                        className={cn(
                          'text-center text-[0.72rem] tabular-nums',
                          last ? 'text-ink' : 'text-mute',
                        )}
                      >
                        {short.format(h.start)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
        )}

        <Section
          title="Agenda"
          action={
            <Link href="/gestion/agenda" className={linkClass}>
              Ajouter
            </Link>
          }
          className={d.money ? undefined : 'xl:col-span-2'}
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
