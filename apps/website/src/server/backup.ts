import { gunzipSync, gzipSync } from 'node:zlib';
import { Prisma as Schema, type Database } from '@carter-family/database';

/**
 * Sauvegarde de la base (ADR 0021) : toutes les tables dans un fichier JSON compressé, les images
 * à part (une par fichier, envoyées une seule fois puisqu'une image ne change jamais).
 * Même disposition sur GitHub et sur le disque : `sauvegardes/<date>.json.gz` et `images/<id>`.
 */

/**
 * Toutes les tables, dans l'ordre où la restauration doit les remplir (une table après celles
 * qu'elle référence). Un test vérifie qu'aucune table du schéma n'est oubliée.
 */
export const BACKUP_TABLES = [
  'discordRole',
  'grade',
  'image',
  'galleryCategory',
  'member',
  'account',
  'crew',
  'zone',
  'absence',
  'memberChange',
  'privateNote',
  'item',
  'warehouse',
  'weapon',
  'movement',
  'activity',
  'activityParticipant',
  'activityLine',
  'ledgerEntry',
  'memberPay',
  'warning',
  'weekClose',
  'event',
  'eventMessage',
  'eventReply',
  'setting',
  'contract',
  'drugContract',
  'sitePhoto',
  'portrait',
  'application',
  'applicationPhoto',
] as const;

type BackupTable = (typeof BACKUP_TABLES)[number];

/** Tables du schéma absentes de la sauvegarde : doit rester vide (vérifié par un test). */
export const forgottenTables = () =>
  Object.values(Schema.ModelName)
    .map((model) => model[0]!.toLowerCase() + model.slice(1))
    .filter((name) => !(BACKUP_TABLES as readonly string[]).includes(name));
type Row = Record<string, unknown>;

export interface Snapshot {
  version: 1;
  createdAt: string;
  /** Dernière migration appliquée : la restauration exige le même schéma. */
  migration: string | null;
  /** Les images sans leur contenu, rangé dans `images/<id>`. */
  tables: Record<BackupTable, Row[]>;
}

export const SNAPSHOT_DIR = 'sauvegardes';
const IMAGE_DIR = 'images';
export const imagePath = (id: string) => `${IMAGE_DIR}/${id}`;

/** Accès générique à une table : chaque délégué Prisma a les mêmes méthodes de base. */
interface Delegate {
  findMany(args?: object): Promise<Row[]>;
  createMany(args: { data: Row[] }): Promise<unknown>;
  create(args: { data: Row }): Promise<unknown>;
  deleteMany(): Promise<unknown>;
}
const table = (prisma: Database, name: BackupTable) => prisma[name] as unknown as Delegate;

async function latestMigration(prisma: Database) {
  const rows = await prisma.$queryRaw<{ migration_name: string }[]>`
    SELECT migration_name FROM _prisma_migrations
    WHERE finished_at IS NOT NULL ORDER BY finished_at DESC, migration_name DESC LIMIT 1`;
  return rows[0]?.migration_name ?? null;
}

export async function readSnapshot(prisma: Database): Promise<Snapshot> {
  const tables = {} as Snapshot['tables'];
  for (const name of BACKUP_TABLES)
    tables[name] = await table(prisma, name).findMany(
      name === 'image' ? { select: { id: true, mime: true, createdAt: true } } : undefined,
    );
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    migration: await latestMigration(prisma),
    tables,
  };
}

async function readImageData(prisma: Database, id: string) {
  const image = await prisma.image.findUnique({ where: { id }, select: { data: true } });
  if (!image) throw new Error(`Image ${id} disparue pendant la sauvegarde.`);
  return new Uint8Array(image.data);
}

/** `2026-12-12T13-05-00Z.json.gz` : trié par nom = trié par date. */
export const snapshotPath = (snapshot: Snapshot) =>
  `${SNAPSHOT_DIR}/${snapshot.createdAt.replace(/\.\d+Z$/, 'Z').replaceAll(':', '-')}.json.gz`;

export const encodeSnapshot = (snapshot: Snapshot) =>
  new Uint8Array(gzipSync(JSON.stringify(snapshot)));

export function decodeSnapshot(data: Uint8Array): Snapshot {
  const parsed = JSON.parse(gunzipSync(data).toString('utf8')) as Snapshot;
  if (parsed.version !== 1 || typeof parsed.tables !== 'object')
    throw new Error("Ce fichier n'est pas une sauvegarde de la gestion.");
  return parsed;
}

/** Les fichiers d'une sauvegarde ; le contenu des images n'est lu qu'au besoin. */
export function backupFiles(prisma: Database, snapshot: Snapshot) {
  const data = encodeSnapshot(snapshot);
  return [
    { path: snapshotPath(snapshot), read: async () => data },
    ...snapshot.tables.image.map((image) => ({
      path: imagePath(String(image.id)),
      read: () => readImageData(prisma, String(image.id)),
    })),
  ];
}

/**
 * Remplit une base neuve (migrations appliquées, ni compte ni membre) depuis une sauvegarde, en
 * une seule transaction : en cas d'erreur, la base reste comme avant.
 */
export async function restoreSnapshot(
  prisma: Database,
  snapshot: Snapshot,
  readImage: (id: string) => Promise<Uint8Array>,
) {
  const migration = await latestMigration(prisma);
  if (migration !== snapshot.migration)
    throw new Error(
      `Schéma différent : la sauvegarde attend la migration « ${snapshot.migration} », ` +
        `la base est à « ${migration} ».`,
    );
  // une gestion utilisée a toujours un compte : sans compte ni membre, la base est neuve (seules
  // les lignes posées par les migrations, comme les filtres de la galerie, y sont), on la vide
  if ((await prisma.account.count()) + (await prisma.member.count()) > 0)
    throw new Error('La base contient déjà des comptes ou des membres : restauration refusée.');

  await prisma.$transaction(
    async (tx) => {
      for (const name of [...BACKUP_TABLES].reverse())
        await table(tx as Database, name).deleteMany();
      for (const name of BACKUP_TABLES) {
        const rows = snapshot.tables[name] ?? [];
        if (name === 'image') {
          for (const row of rows)
            await table(tx as Database, name).create({
              data: { ...row, data: await readImage(String(row.id)) },
            });
        } else if (rows.length)
          await table(tx as Database, name).createMany({
            // un champ JSON vide se réécrit avec la valeur « nulle » de la base (ADR 0035)
            data:
              name === 'application'
                ? rows.map((row) => ({ ...row, transcript: row.transcript ?? Schema.DbNull }))
                : rows,
          });
      }
    },
    { timeout: 10 * 60_000 },
  );
  return Object.fromEntries(BACKUP_TABLES.map((name) => [name, snapshot.tables[name].length]));
}
