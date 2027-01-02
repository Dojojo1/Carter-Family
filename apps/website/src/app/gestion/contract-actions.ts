'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { amountSchema, field, firstIssue, idSchema, phoneSchema, text } from '@/server/form-data';
import { readImageUpload } from '@/server/images';
import { findOrCreateNamed, nameTaken, type NamedKind } from '@/server/crews';
import { requireAccount, requireDatabase } from '@/server/session';

/** Ce que les contrats garage (ADR 0013) et drogue (ADR 0027) ont en commun. */
const termsSchema = z.object({
  memberId: idSchema.optional(),
  amount: amountSchema,
  startsOn: z.iso.date('Date de début invalide.'),
  endsOn: z.iso.date('Date de fin invalide.').optional(),
  status: z.enum(['ACTIVE', 'DONE', 'CANCELLED']),
  notes: text(1000),
});

const day = (value: string) => new Date(`${value}T00:00:00Z`);

/** Termes communs d'un contrat, contrôlés (dates dans l'ordre, membre existant) et prêts à enregistrer. */
async function readTerms(formData: FormData) {
  const parsed = termsSchema.safeParse({
    memberId: field(formData, 'memberId') || undefined,
    amount: field(formData, 'amount') || '0',
    startsOn: field(formData, 'startsOn'),
    endsOn: field(formData, 'endsOn') || undefined,
    status: field(formData, 'status') || 'ACTIVE',
    notes: field(formData, 'notes'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { startsOn, endsOn, memberId, ...rest } = parsed.data;
  if (endsOn && endsOn < startsOn) return { error: 'La fin doit venir après le début.' };
  if (memberId && !(await requireDatabase().member.findUnique({ where: { id: memberId } })))
    return { error: 'Membre introuvable.' };
  return {
    terms: {
      ...rest,
      memberId: memberId ?? null,
      startsOn: day(startsOn),
      endsOn: endsOn ? day(endsOn) : null,
    },
  };
}

export async function saveContract(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const garage = text(80).min(1, 'Nom du garage obligatoire.').safeParse(field(formData, 'garage'));
  if (!garage.success) return { error: firstIssue(garage.error) };
  const read = await readTerms(formData);
  if ('error' in read) return { error: read.error };
  const photo = await readImageUpload(formData, 'photo');
  if (photo && 'error' in photo) return photo;

  const data = { ...read.terms, garage: garage.data };
  const id = field(formData, 'id');
  await requireDatabase().$transaction(async (tx) => {
    const saved = id
      ? await tx.contract.update({ where: { id: idSchema.parse(id) }, data })
      : await tx.contract.create({ data });
    if (!photo) return;
    const image = await tx.image.create({ data: { mime: photo.mime, data: photo.bytes } });
    await tx.contract.update({ where: { id: saved.id }, data: { imageId: image.id } });
    if (saved.imageId) await tx.image.delete({ where: { id: saved.imageId } });
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

export async function deleteContract(formData: FormData) {
  await requireAccount('contracts.manage');
  await requireDatabase().$transaction(async (tx) => {
    const removed = await tx.contract.delete({
      where: { id: idSchema.parse(field(formData, 'id')) },
    });
    if (removed.imageId) await tx.image.delete({ where: { id: removed.imageId } });
  });
  changed('/gestion', 'layout');
}

// ───────── Contrats drogue, groupes et zones (ADR 0027) ─────────

const drugContractSchema = z.object({
  crew: text(60).min(1, 'Nom du groupe obligatoire.'),
  zone: text(60).min(1, 'Nom de la zone obligatoire.'),
  priceKind: z.enum(['WEEKLY', 'TOTAL']),
});

export async function saveDrugContract(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const own = drugContractSchema.safeParse({
    crew: field(formData, 'crew'),
    zone: field(formData, 'zone'),
    priceKind: field(formData, 'priceKind') || 'WEEKLY',
  });
  if (!own.success) return { error: firstIssue(own.error) };
  const read = await readTerms(formData);
  if ('error' in read) return { error: read.error };
  const { crew, zone, priceKind } = own.data;
  const id = field(formData, 'id');
  await requireDatabase().$transaction(async (tx) => {
    const data = {
      ...read.terms,
      priceKind,
      crewId: (await findOrCreateNamed(tx, 'crew', crew)).id,
      zoneId: (await findOrCreateNamed(tx, 'zone', zone)).id,
    };
    if (id) await tx.drugContract.update({ where: { id: idSchema.parse(id) }, data });
    else await tx.drugContract.create({ data });
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

export async function deleteDrugContract(formData: FormData) {
  await requireAccount('contracts.manage');
  await requireDatabase().drugContract.delete({
    where: { id: idSchema.parse(field(formData, 'id')) },
  });
  changed('/gestion', 'layout');
}

const crewSchema = z.object({
  relation: z.enum(['ALLY', 'NEUTRAL', 'ENEMY']),
  contact: text(80),
  phone: phoneSchema,
  notes: text(1000),
});

/** Fiche d'un groupe (ADR 0040) : relation, contact et notes ; sans `id`, un groupe à ajouter. */
export async function saveCrew(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const parsed = crewSchema.safeParse({
    relation: field(formData, 'relation') || 'NEUTRAL',
    contact: field(formData, 'contact'),
    phone: field(formData, 'phone'),
    notes: field(formData, 'notes'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const prisma = requireDatabase();
  const id = field(formData, 'id');
  if (id) {
    await prisma.crew.update({ where: { id: idSchema.parse(id) }, data: parsed.data });
  } else {
    const name = text(60).min(1, 'Nom du groupe obligatoire.').safeParse(field(formData, 'name'));
    if (!name.success) return { error: firstIssue(name.error) };
    if (await nameTaken(prisma, 'crew', name.data)) return { error: 'Ce groupe existe déjà.' };
    await prisma.crew.create({ data: { ...parsed.data, name: name.data } });
  }
  changed('/gestion', 'layout');
  return { ok: true };
}

const kindSchema = z.enum(['crew', 'zone']);

/** Renomme un groupe ou une zone ; une transac garde le nom de son groupe en clair, mis à jour aussi. */
export async function renameNamed(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const kind = kindSchema.parse(field(formData, 'kind'));
  const id = idSchema.parse(field(formData, 'id'));
  const name = text(60).min(1, 'Nom obligatoire.').safeParse(field(formData, 'name'));
  if (!name.success) return { error: firstIssue(name.error) };
  const prisma = requireDatabase();
  if (await nameTaken(prisma, kind, name.data, id))
    return { error: 'Ce nom existe déjà : utilise « Fusionner » à la place.' };
  await prisma.$transaction(async (tx) => {
    if (kind === 'zone') {
      await tx.zone.update({ where: { id }, data: { name: name.data } });
      return;
    }
    await tx.crew.update({ where: { id }, data: { name: name.data } });
    await tx.activity.updateMany({ where: { crewId: id }, data: { label: name.data } });
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Fusionne un groupe ou une zone dans un autre : tout ce qui y était lié suit, puis il disparaît. */
export async function mergeNamed(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const kind = kindSchema.parse(field(formData, 'kind'));
  const id = idSchema.parse(field(formData, 'id'));
  const into = idSchema.safeParse(field(formData, 'into'));
  if (!into.success) return { error: 'Choisis dans quoi fusionner.' };
  if (into.data === id) return { error: 'Choisis un autre nom.' };
  const prisma = requireDatabase();
  await prisma.$transaction(async (tx) => {
    if (kind === 'zone') {
      await tx.zone.findUniqueOrThrow({ where: { id: into.data } });
      await tx.drugContract.updateMany({ where: { zoneId: id }, data: { zoneId: into.data } });
      await tx.zone.delete({ where: { id } });
      return;
    }
    const target = await tx.crew.findUniqueOrThrow({ where: { id: into.data } });
    await tx.drugContract.updateMany({ where: { crewId: id }, data: { crewId: target.id } });
    await tx.activity.updateMany({
      where: { crewId: id },
      data: { crewId: target.id, label: target.name },
    });
    await tx.privateNote.updateMany({ where: { crewId: id }, data: { crewId: target.id } });
    // la fiche gardée reprend ce qui lui manque ; les notes des deux sont gardées
    const source = await tx.crew.findUniqueOrThrow({ where: { id } });
    await tx.crew.update({
      where: { id: target.id },
      data: {
        relation: target.relation === 'NEUTRAL' ? source.relation : target.relation,
        contact: target.contact || source.contact,
        phone: target.phone || source.phone,
        notes: [target.notes, source.notes].filter(Boolean).join('\n'),
      },
    });
    await tx.crew.delete({ where: { id } });
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Supprime un nom qui ne sert plus à rien ; un nom encore utilisé se fusionne (jamais d'historique perdu). */
async function deleteUnused(kind: NamedKind, formData: FormData) {
  await requireAccount('contracts.manage');
  const id = idSchema.parse(field(formData, 'id'));
  const prisma = requireDatabase();
  if (kind === 'zone') {
    if ((await prisma.drugContract.count({ where: { zoneId: id } })) === 0)
      await prisma.zone.delete({ where: { id } });
  } else {
    const [contracts, transacs, notes] = await Promise.all([
      prisma.drugContract.count({ where: { crewId: id } }),
      prisma.activity.count({ where: { crewId: id } }),
      prisma.privateNote.count({ where: { crewId: id } }),
    ]);
    // une note privée retient le groupe : on ne l'efface pas sans que ses lecteurs le sachent
    if (contracts + transacs + notes === 0) await prisma.crew.delete({ where: { id } });
  }
  changed('/gestion', 'layout');
}

export async function deleteCrew(formData: FormData) {
  await deleteUnused('crew', formData);
}

export async function deleteZone(formData: FormData) {
  await deleteUnused('zone', formData);
}
