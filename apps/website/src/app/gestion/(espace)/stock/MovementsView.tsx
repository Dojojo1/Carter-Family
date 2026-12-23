import { deleteMovement } from '@/app/gestion/stock-actions';
import { Empty, Table } from '@/components/gestion/bits';
import { Section } from '@/components/gestion/Panel';

import { count, MOVEMENT_LABELS } from '@/config/management-labels';
import { requireDatabase } from '@/server/session';
import { visibleWarehouses, type WarehouseViewer } from '@/server/warehouse-access';
import { formatDateTime } from '@/server/week';
import { Removable, RemoveButton } from '@/components/gestion/Removable';

const KIND_TONE = {
  WITHDRAW: 'text-danger',
  DEPOSIT: 'text-ok',
  ADJUST: 'text-accent/90',
} as const;

/** Les 30 derniers mouvements, lus du registre ou ajoutés à la main. */
export async function MovementsView({
  manage,
  viewer,
}: {
  manage: boolean;
  viewer: WarehouseViewer;
}) {
  const recent = await requireDatabase().movement.findMany({
    where: { warehouse: visibleWarehouses(viewer) },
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
            <Removable as="tr" action={deleteMovement} key={m.id}>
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
                {manage && <RemoveButton id={m.id} ariaLabel="Supprimer ce mouvement" />}
              </td>
            </Removable>
          ))}
        </Table>
      )}
    </Section>
  );
}
