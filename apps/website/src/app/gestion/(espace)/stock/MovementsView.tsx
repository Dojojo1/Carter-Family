import { deleteMovement } from '@/app/gestion/stock-actions';
import { Empty, Table } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';
import { dangerButtonClass } from '@/components/gestion/styles';
import { count, MOVEMENT_LABELS } from '@/config/management-labels';
import { requireDatabase } from '@/server/session';
import { formatDateTime } from '@/server/week';

const KIND_TONE = {
  WITHDRAW: 'text-danger',
  DEPOSIT: 'text-ok',
  ADJUST: 'text-accent/90',
} as const;

/** Les 30 derniers mouvements, lus du registre ou ajoutés à la main. */
export async function MovementsView({ manage }: { manage: boolean }) {
  const recent = await requireDatabase().movement.findMany({
    orderBy: { at: 'desc' },
    take: 30,
    include: {
      item: { select: { name: true } },
      warehouse: { select: { name: true } },
    },
  });
  return (
    <Section title="Derniers mouvements">
      {recent.length === 0 ? (
        <Empty>Aucun mouvement enregistré.</Empty>
      ) : (
        <Table head={['Quand', 'Qui', 'Mouvement', 'Entrepôt', '']} minWidth={560}>
          {recent.map((m) => (
            <tr key={m.id}>
              <td className="whitespace-nowrap tabular-nums text-mute">{formatDateTime(m.at)}</td>
              <td className="text-ink">{m.actorName}</td>
              <td>
                <span className={KIND_TONE[m.kind]}>{MOVEMENT_LABELS[m.kind]}</span>{' '}
                <span className="tabular-nums">
                  {m.kind === 'ADJUST' && m.quantity > 0 ? '+' : ''}
                  {count(m.quantity)}x
                </span>{' '}
                {m.item.name}
                {m.source === 'MANUAL' && <span className="text-xs text-mute"> · à la main</span>}
              </td>
              <td className="text-mute">{m.warehouse.name}</td>
              <td className="w-0">
                {manage && (
                  <form action={deleteMovement}>
                    <input type="hidden" name="id" value={m.id} />
                    <button
                      type="submit"
                      aria-label="Supprimer ce mouvement"
                      className={dangerButtonClass}
                    >
                      Supprimer
                    </button>
                  </form>
                )}
              </td>
            </tr>
          ))}
        </Table>
      )}
    </Section>
  );
}
