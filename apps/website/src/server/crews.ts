import type { Database, Transaction } from '@carter-family/database';
import { isUniqueViolation } from './database-helpers';
import { plainName } from '../utils/plain-text';

// Groupes et zones partagés (ADR 0027) : un nom se crée la première fois qu'il sert, et se retrouve
// ensuite sans tenir compte des majuscules ni des accents.

export type NamedKind = 'crew' | 'zone';
type Db = Database | Transaction;
type Named = { id: string; name: string };

const select = { id: true, name: true } as const;

/** Les noms de la table qui s'écrivent comme `name` (accents et majuscules ignorés). */
async function sameNames(db: Db, kind: NamedKind, name: string): Promise<Named[]> {
  const all = await (kind === 'crew' ? db.crew.findMany({ select }) : db.zone.findMany({ select }));
  const wanted = plainName(name);
  return all.filter((n) => plainName(n.name) === wanted);
}

/** Le groupe ou la zone de ce nom (avec son nom tel qu'enregistré), créé s'il n'existe pas encore. */
export async function findOrCreateNamed(db: Db, kind: NamedKind, name: string): Promise<Named> {
  const [existing] = await sameNames(db, kind, name);
  if (existing) return existing;
  const data = { name };
  try {
    return await (kind === 'crew'
      ? db.crew.create({ data, select })
      : db.zone.create({ data, select }));
  } catch (error) {
    // créé au même instant par quelqu'un d'autre
    const [again] = isUniqueViolation(error) ? await sameNames(db, kind, name) : [];
    if (!again) throw error;
    return again;
  }
}

/** Un autre nom de la même table s'écrit déjà pareil (accents et majuscules ignorés). */
export async function nameTaken(db: Db, kind: NamedKind, name: string, exceptId: string) {
  return (await sameNames(db, kind, name)).some((n) => n.id !== exceptId);
}
