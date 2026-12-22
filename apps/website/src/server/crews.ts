import type { Database, Transaction } from '@carter-family/database';
import { isUniqueViolation } from './database-helpers';
import { plainText } from '../utils/plain-text';

// Groupes et zones partagés (ADR 0027) : un nom se crée la première fois qu'il sert, et se retrouve
// ensuite sans tenir compte des majuscules ni des accents.

export type NamedKind = 'crew' | 'zone';
type Db = Database | Transaction;

const sameName = (a: string, b: string) =>
  plainText(a).replace(/\s+/g, ' ').trim() === plainText(b).replace(/\s+/g, ' ').trim();

/** Les deux tables ont la même forme : on choisit la bonne sans dupliquer le code. */
const named = (db: Db, kind: NamedKind) =>
  (kind === 'crew' ? db.crew : db.zone) as unknown as {
    findMany(args: object): Promise<{ id: string; name: string }[]>;
    create(args: {
      data: { name: string };
      select: { id: true; name: true };
    }): Promise<{ id: string; name: string }>;
  };

/** Le groupe ou la zone de ce nom (avec son nom tel qu'enregistré), créé s'il n'existe pas encore. */
export async function findOrCreateNamed(db: Db, kind: NamedKind, name: string) {
  const table = named(db, kind);
  const existing = (await table.findMany({ select: { id: true, name: true } })).find((n) =>
    sameName(n.name, name),
  );
  if (existing) return existing;
  try {
    return await table.create({ data: { name }, select: { id: true, name: true } });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const again = (await table.findMany({ select: { id: true, name: true } })).find((n) =>
      sameName(n.name, name),
    );
    if (!again) throw error;
    return again;
  }
}

/** Un autre nom de la même table s'écrit déjà pareil (accents et majuscules ignorés). */
export async function nameTaken(db: Db, kind: NamedKind, name: string, exceptId: string) {
  const all = await named(db, kind).findMany({ select: { id: true, name: true } });
  return all.some((n) => n.id !== exceptId && sameName(n.name, name));
}
