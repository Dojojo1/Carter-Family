import { Empty, Table } from '@/components/gestion/bits';
import { dollars } from '@/config/management-labels';
import type { loadWeekHeists } from '@/server/dashboard';
import { formatDateTime } from '@/server/week';
import { cn } from '@/utils/cn';

type WeekHeists = Awaited<ReturnType<typeof loadWeekHeists>>;

/** Récap des braquages de la famille : nombre et gains par lieu, puis chaque braquage. */
export function HeistRecap({ heists }: { heists: WeekHeists }) {
  return (
    <>
      <div className="grid grid-cols-1 border-y border-line sm:grid-cols-3">
        {heists.places.map((p) => (
          <div
            key={p.place}
            className="border-line py-4 sm:border-l sm:pl-5 sm:first:border-l-0 sm:first:pl-0 [&:not(:first-child)]:border-t sm:[&:not(:first-child)]:border-t-0"
          >
            <p className="text-[0.7rem] uppercase tracking-[0.2em] text-mute">{p.place}</p>
            <p className="mt-2 flex items-baseline gap-3">
              <span
                className={cn(
                  'font-didone text-[1.6rem] leading-none tabular-nums',
                  p.count === 0 && 'text-mute',
                )}
              >
                {p.count}
              </span>
              <span className="text-[0.82rem] text-mute">
                {p.count > 1 ? 'faits' : 'fait'} · {dollars(p.gains)}
              </span>
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6">
        {heists.list.length === 0 ? (
          <Empty>Aucun braquage noté cette semaine.</Empty>
        ) : (
          <Table head={['Quand', 'Braquage', 'Participants', 'Gain']} minWidth={620}>
            {heists.list.map((h) => (
              <tr key={h.id}>
                <td className="whitespace-nowrap text-mute">{formatDateTime(h.at)}</td>
                <th scope="row" className="text-left text-ink">
                  {h.place}
                </th>
                <td>{h.people.join(', ') || '—'}</td>
                <td className={cn('whitespace-nowrap tabular-nums', h.amount === 0 && 'text-mute')}>
                  {dollars(h.amount)}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </>
  );
}
