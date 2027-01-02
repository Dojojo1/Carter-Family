import type { Metadata } from 'next';
import { SubNav } from '@/components/gestion/bits';
import { PageTitle } from '@/components/gestion/PageClock';
import { can } from '@/server/permissions';
import { requireAccount, requireDatabase } from '@/server/session';
import { Crews, type CrewCard } from './Crews';
import { DrugContracts } from './DrugContracts';
import { GarageContracts } from './GarageContracts';

export const metadata: Metadata = { title: 'Contrats' };

const VIEWS = ['garage', 'drogue', 'groupes'] as const;

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string }>;
}) {
  const account = await requireAccount('contracts.view');
  const manage = can(account, 'contracts.manage');
  const { vue } = await searchParams;
  const view = VIEWS.find((v) => v === vue) ?? 'garage';
  const prisma = requireDatabase();

  const [members, crews, zones] = await Promise.all([
    prisma.member.findMany({
      where: { status: { not: 'LEFT' } },
      orderBy: { rpName: 'asc' },
      select: { id: true, rpName: true },
    }),
    prisma.crew.findMany({
      orderBy: { name: 'asc' },
      include: {
        drugContracts: {
          where: { status: 'ACTIVE' },
          select: { zone: { select: { name: true } } },
        },
        _count: { select: { activities: true, drugContracts: true, privateNotes: true } },
      },
    }),
    prisma.zone.findMany({
      orderBy: { name: 'asc' },
      include: {
        drugContracts: {
          where: { status: 'ACTIVE' },
          select: { crew: { select: { name: true } } },
        },
        _count: { select: { drugContracts: true } },
      },
    }),
  ]);
  const memberOptions = members.map((m) => ({ value: m.id, label: m.rpName }));

  return (
    <>
      <PageTitle title="Contrats" />
      <SubNav
        clock
        base="/gestion/contrats"
        current={view}
        items={[
          { key: 'garage', label: 'Garage' },
          { key: 'drogue', label: 'Drogue' },
          { key: 'groupes', label: 'Groupes', count: crews.length },
        ]}
      />

      {view === 'garage' && (
        <GarageContracts
          manage={manage}
          members={memberOptions}
          contracts={await prisma.contract.findMany({
            orderBy: [{ status: 'asc' }, { startsOn: 'desc' }],
            include: { member: { select: { rpName: true } } },
          })}
        />
      )}

      {view === 'drogue' && (
        <DrugContracts
          manage={manage}
          members={memberOptions}
          crews={crews.map((c) => c.name)}
          zones={zones.map((z) => z.name)}
          contracts={await prisma.drugContract.findMany({
            orderBy: [{ status: 'asc' }, { startsOn: 'desc' }],
            include: {
              crew: { select: { name: true } },
              zone: { select: { name: true } },
              member: { select: { rpName: true } },
            },
          })}
        />
      )}

      {view === 'groupes' && (
        <CrewsView
          manage={manage}
          readNotes={can(account, 'notes.private')}
          crews={crews}
          zones={zones}
        />
      )}
    </>
  );
}

/** Fiches des groupes : leurs transacs (nombre, argent, dernière) s'ajoutent aux contrats. */
async function CrewsView({
  manage,
  readNotes,
  crews,
  zones,
}: {
  manage: boolean;
  readNotes: boolean;
  crews: {
    id: string;
    name: string;
    relation: CrewCard['relation'];
    contact: string;
    phone: string;
    notes: string;
    drugContracts: { zone: { name: string } }[];
    _count: { activities: number; drugContracts: number; privateNotes: number };
  }[];
  zones: {
    id: string;
    name: string;
    drugContracts: { crew: { name: string } }[];
    _count: { drugContracts: number };
  }[];
}) {
  const sums = await requireDatabase().activity.groupBy({
    by: ['crewId'],
    where: { crewId: { not: null } },
    _sum: { amount: true },
    _max: { at: true },
  });
  // lues en base seulement pour qui a le droit de les voir
  const privateNotes = readNotes
    ? await requireDatabase().privateNote.findMany({
        where: { crewId: { not: null } },
        orderBy: { createdAt: 'desc' },
      })
    : null;
  const byCrew = new Map(sums.map((s) => [s.crewId, s]));
  return (
    <Crews
      manage={manage}
      crews={crews.map((c) => ({
        id: c.id,
        name: c.name,
        zones: [...new Set(c.drugContracts.map((d) => d.zone.name))],
        contracts: c._count.drugContracts,
        transacs: c._count.activities,
        total: byCrew.get(c.id)?._sum.amount ?? 0,
        lastTransac: byCrew.get(c.id)?._max.at ?? null,
        relation: c.relation,
        contact: c.contact,
        phone: c.phone,
        notes: c.notes,
        used: c._count.activities + c._count.drugContracts + c._count.privateNotes > 0,
        privateNotes: privateNotes?.filter((n) => n.crewId === c.id) ?? null,
      }))}
      zones={zones.map((z) => ({
        id: z.id,
        name: z.name,
        rentedBy: [...new Set(z.drugContracts.map((d) => d.crew.name))],
        contracts: z._count.drugContracts,
      }))}
    />
  );
}
