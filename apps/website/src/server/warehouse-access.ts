import type { Database, Prisma } from '@carter-family/database';

/**
 * Coffres réservés à certains grades (ADR 0032) : un coffre sans grade choisi est ouvert à tous ;
 * sinon seuls ces grades le voient. Le propriétaire voit tout.
 */
export interface WarehouseViewer {
  isOwner: boolean;
  grade: { id: string } | null;
}

/** Filtre Prisma des coffres qu'un compte voit. */
export function visibleWarehouses(viewer: WarehouseViewer): Prisma.WarehouseWhereInput {
  if (viewer.isOwner) return {};
  return {
    OR: [
      { allowedGradeIds: { isEmpty: true } },
      ...(viewer.grade ? [{ allowedGradeIds: { has: viewer.grade.id } }] : []),
    ],
  };
}

/** Filtre Prisma des armes qu'un compte voit : sorties, ou rangées dans un coffre qu'il voit. */
export function visibleWeapons(viewer: WarehouseViewer): Prisma.WeaponWhereInput {
  // `warehouse: {}` ne veut pas dire « n'importe quel coffre » pour Prisma : le propriétaire n'a
  // simplement pas de filtre
  if (viewer.isOwner) return {};
  return { OR: [{ warehouseId: null }, { warehouse: visibleWarehouses(viewer) }] };
}

/** Coffres ouverts à tous : ce qu'on peut montrer hors du site (rapport de la semaine). */
export const publicWarehouses: Prisma.WarehouseWhereInput = { allowedGradeIds: { isEmpty: true } };

export function canSeeWarehouse(
  viewer: WarehouseViewer,
  warehouse: { allowedGradeIds: string[] },
): boolean {
  return (
    viewer.isOwner ||
    warehouse.allowedGradeIds.length === 0 ||
    (viewer.grade !== null && warehouse.allowedGradeIds.includes(viewer.grade.id))
  );
}

/** Identifiants des coffres qu'un compte voit. */
export async function visibleWarehouseIds(
  prisma: Database,
  viewer: WarehouseViewer,
): Promise<string[]> {
  const rows = await prisma.warehouse.findMany({
    where: visibleWarehouses(viewer),
    select: { id: true },
  });
  return rows.map((row) => row.id);
}

/**
 * Le coffre, s'il existe et que le compte le voit ; sinon null, comme s'il n'existait pas.
 */
export async function findVisibleWarehouse(prisma: Database, viewer: WarehouseViewer, id: string) {
  return prisma.warehouse.findFirst({ where: { AND: [{ id }, visibleWarehouses(viewer)] } });
}
