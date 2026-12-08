/**
 * Données d'exemple pour essayer la gestion en local (membres fictifs, objets, entrepôt, retraits).
 * Usage : pnpm gestion:demo          (ajoute, sans doublon)
 *         pnpm gestion:demo --retirer (enlève exactement ce qui a été ajouté)
 */
import { createDatabase } from '@carter-family/database';

const MEMBERS = ['Marco Vitale', 'Elena Russo', 'Dante Moreau', 'Sofia Bellini', 'Luca Ferraro'];
const WAREHOUSE = 'Entrepôt démo';

const ITEMS = [
  {
    name: 'Pochon de coke',
    category: 'DRUGS',
    rule: 'JUSTIFY',
    urgentBelow: 100,
    okUpTo: 800,
    unitPrice: 150,
  },
  {
    name: 'Pochon de meth',
    category: 'DRUGS',
    rule: 'JUSTIFY',
    urgentBelow: 100,
    okUpTo: 800,
    unitPrice: 180,
  },
  {
    name: 'Lean',
    category: 'DRUGS',
    rule: 'JUSTIFY',
    urgentBelow: 50,
    okUpTo: 500,
    unitPrice: 120,
  },
  {
    name: 'Pavot',
    category: 'RAW_MATERIALS',
    rule: 'CONSUMABLE',
    urgentBelow: 1200,
    okUpTo: 2400,
    unitPrice: 5,
  },
  {
    name: 'Acide',
    category: 'RAW_MATERIALS',
    rule: 'CONSUMABLE',
    urgentBelow: 2000,
    okUpTo: 6000,
    unitPrice: 4,
  },
  {
    name: 'Graine',
    category: 'RAW_MATERIALS',
    rule: 'CONSUMABLE',
    urgentBelow: 100,
    okUpTo: 1000,
    unitPrice: 10,
  },
  {
    name: 'Pot',
    category: 'RAW_MATERIALS',
    rule: 'CONSUMABLE',
    urgentBelow: 20,
    okUpTo: 200,
    unitPrice: 15,
  },
  {
    name: 'Couteau',
    category: 'MELEE_WEAPONS',
    rule: 'RETURN',
    urgentBelow: null,
    okUpTo: null,
    unitPrice: 300,
  },
  {
    name: 'Batte de baseball',
    category: 'MELEE_WEAPONS',
    rule: 'RETURN',
    urgentBelow: null,
    okUpTo: null,
    unitPrice: 200,
  },
  {
    name: 'Pistolet',
    category: 'FIREARMS',
    rule: 'RETURN',
    urgentBelow: 3,
    okUpTo: 20,
    unitPrice: 5000,
  },
  {
    name: 'SMG',
    category: 'FIREARMS',
    rule: 'RETURN',
    urgentBelow: 2,
    okUpTo: 10,
    unitPrice: 15000,
  },
  {
    name: 'Munition pistolet',
    category: 'AMMO',
    rule: 'JUSTIFY',
    urgentBelow: 100,
    okUpTo: 1000,
    unitPrice: 20,
  },
  {
    name: 'Munition SMG',
    category: 'AMMO',
    rule: 'JUSTIFY',
    urgentBelow: 100,
    okUpTo: 1000,
    unitPrice: 30,
  },
  {
    name: 'Perceuse',
    category: 'HEIST_GEAR',
    rule: 'RETURN',
    urgentBelow: 1,
    okUpTo: 5,
    unitPrice: 2500,
  },
  {
    name: 'Thermite',
    category: 'HEIST_GEAR',
    rule: 'JUSTIFY',
    urgentBelow: 2,
    okUpTo: 10,
    unitPrice: 4000,
  },
  {
    name: 'Kit de réparation',
    category: 'MISC',
    rule: 'CONSUMABLE',
    urgentBelow: 5,
    okUpTo: 50,
    unitPrice: 500,
  },
  {
    name: 'Bidon d’essence',
    category: 'MISC',
    rule: 'CONSUMABLE',
    urgentBelow: 5,
    okUpTo: 50,
    unitPrice: 100,
  },
] as const;

// Stock de départ de l'entrepôt démo (inventaire), puis quelques retraits récents.
const START_STOCK: Record<string, number> = {
  'Pochon de coke': 400,
  'Pochon de meth': 250,
  Lean: 120,
  Pavot: 1800,
  Graine: 300,
  Pistolet: 6,
  'Munition pistolet': 500,
  Thermite: 4,
  'Kit de réparation': 20,
};
const WITHDRAWALS: [member: string, item: string, quantity: number, minutesAgo: number][] = [
  ['Marco Vitale', 'Pochon de coke', 50, 25],
  ['Elena Russo', 'Pochon de coke', 40, 40],
  ['Dante Moreau', 'Pochon de meth', 30, 55],
  ['Sofia Bellini', 'Pistolet', 1, 70],
  ['Luca Ferraro', 'Munition pistolet', 60, 90],
];

if (!process.env.DATABASE_URL) {
  process.stderr.write('DATABASE_URL manquante (apps/website/.env).\n');
  process.exit(1);
}
const database = createDatabase(process.env.DATABASE_URL, { maxConnections: 1 });
const { prisma } = database;

try {
  if (process.argv.includes('--retirer')) {
    // L'entrepôt emporte ses mouvements ; les objets emportent les lignes d'activité liées.
    await prisma.warehouse.deleteMany({ where: { name: WAREHOUSE } });
    await prisma.member.deleteMany({ where: { rpName: { in: MEMBERS } } });
    await prisma.item.deleteMany({ where: { name: { in: ITEMS.map((i) => i.name) } } });
    process.stdout.write('Données d’exemple retirées.\n');
  } else {
    const grades = await prisma.grade.findMany({ orderBy: { rank: 'asc' }, select: { id: true } });
    const memberIds = new Map<string, string>();
    for (const [i, rpName] of MEMBERS.entries()) {
      const existing = await prisma.member.findFirst({ where: { rpName } });
      const member =
        existing ??
        (await prisma.member.create({
          data: {
            rpName,
            joinedAt: new Date('2026-11-01T00:00:00Z'),
            gradeId: grades.length ? (grades[(i + 1) % grades.length]?.id ?? null) : null,
            note: 'Membre d’exemple',
          },
        }));
      memberIds.set(rpName, member.id);
    }
    const itemIds = new Map<string, string>();
    for (const item of ITEMS) {
      const saved = await prisma.item.upsert({
        where: { name: item.name },
        create: item,
        update: {},
      });
      itemIds.set(item.name, saved.id);
    }
    const warehouse =
      (await prisma.warehouse.findUnique({ where: { name: WAREHOUSE } })) ??
      (await prisma.warehouse.create({ data: { name: WAREHOUSE } }));
    if ((await prisma.movement.count({ where: { warehouseId: warehouse.id } })) === 0) {
      const now = Date.now();
      await prisma.movement.createMany({
        data: [
          ...Object.entries(START_STOCK).map(([name, quantity]) => ({
            warehouseId: warehouse.id,
            itemId: itemIds.get(name) ?? '',
            actorName: 'Inventaire de départ',
            kind: 'ADJUST' as const,
            quantity,
            at: new Date(now - 3 * 3600 * 1000),
          })),
          ...WITHDRAWALS.map(([member, name, quantity, minutesAgo]) => ({
            warehouseId: warehouse.id,
            itemId: itemIds.get(name) ?? '',
            memberId: memberIds.get(member) ?? null,
            actorName: member,
            kind: 'WITHDRAW' as const,
            quantity,
            at: new Date(now - minutesAgo * 60 * 1000),
          })),
        ],
      });
    }
    process.stdout.write(
      `${MEMBERS.length} membres, ${ITEMS.length} objets et « ${WAREHOUSE} » prêts.\n` +
        'Pour tout enlever : pnpm gestion:demo --retirer\n',
    );
  }
} finally {
  await database.close();
}
