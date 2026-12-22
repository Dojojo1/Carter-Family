'use server';

import { changed } from '@/server/live';
import { z } from 'zod';
import type { FormState } from '@/app/gestion/form-state';
import { amountSchema, field, firstIssue, idSchema, text } from '@/server/form-data';
import { readImageUpload } from '@/server/images';
import { findOrCreateNamed, nameTaken } from '@/server/crews';
import { requireAccount, requireDatabase } from '@/server/session';

/** Contrats passés par la famille avec des garages (ADR 0013). */
const contractSchema = z.object({
  garage: text(80).min(1, 'Nom du garage obligatoire.'),
  memberId: idSchema.optional(),
  amount: amountSchema,
  startsOn: z.iso.date('Date de début invalide.'),
  endsOn: z.iso.date('Date de fin invalide.').optional(),
  status: z.enum(['ACTIVE', 'DONE', 'CANCELLED']),
  notes: text(1000),
});

const day = (value: string) => new Date(`${value}T00:00:00Z`);

export async function saveContract(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const parsed = contractSchema.safeParse({
    garage: field(formData, 'garage'),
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
  const photo = await readImageUpload(formData, 'photo');
  if (photo && 'error' in photo) return photo;

  const prisma = requireDatabase();
  if (memberId && !(await prisma.member.findUnique({ where: { id: memberId } })))
    return { error: 'Membre introuvable.' };
  const data = {
    ...rest,
    memberId: memberId ?? null,
    startsOn: day(startsOn),
    endsOn: endsOn ? day(endsOn) : null,
  };
  const id = field(formData, 'id');
  await prisma.$transaction(async (tx) => {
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
  memberId: idSchema.optional(),
  priceKind: z.enum(['WEEKLY', 'TOTAL']),
  amount: amountSchema,
  startsOn: z.iso.date('Date de début invalide.'),
  endsOn: z.iso.date('Date de fin invalide.').optional(),
  status: z.enum(['ACTIVE', 'DONE', 'CANCELLED']),
  notes: text(1000),
});

export async function saveDrugContract(_state: FormState, formData: FormData): Promise<FormState> {
  await requireAccount('contracts.manage');
  const parsed = drugContractSchema.safeParse({
    crew: field(formData, 'crew'),
    zone: field(formData, 'zone'),
    memberId: field(formData, 'memberId') || undefined,
    priceKind: field(formData, 'priceKind') || 'WEEKLY',
    amount: field(formData, 'amount') || '0',
    startsOn: field(formData, 'startsOn'),
    endsOn: field(formData, 'endsOn') || undefined,
    status: field(formData, 'status') || 'ACTIVE',
    notes: field(formData, 'notes'),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const { crew, zone, startsOn, endsOn, memberId, ...rest } = parsed.data;
  if (endsOn && endsOn < startsOn) return { error: 'La fin doit venir après le début.' };

  const prisma = requireDatabase();
  if (memberId && !(await prisma.member.findUnique({ where: { id: memberId } })))
    return { error: 'Membre introuvable.' };
  const id = field(formData, 'id');
  await prisma.$transaction(async (tx) => {
    const data = {
      ...rest,
      crewId: (await findOrCreateNamed(tx, 'crew', crew)).id,
      zoneId: (await findOrCreateNamed(tx, 'zone', zone)).id,
      memberId: memberId ?? null,
      startsOn: day(startsOn),
      endsOn: endsOn ? day(endsOn) : null,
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
    await tx.crew.delete({ where: { id } });
  });
  changed('/gestion', 'layout');
  return { ok: true };
}

/** Supprime un nom qui ne sert plus à rien ; un nom encore utilisé se fusionne (jamais d'historique perdu). */
async function deleteUnused(kind: 'crew' | 'zone', formData: FormData) {
  await requireAccount('contracts.manage');
  const id = idSchema.parse(field(formData, 'id'));
  const prisma = requireDatabase();
  if (kind === 'zone') {
    if ((await prisma.drugContract.count({ where: { zoneId: id } })) === 0)
      await prisma.zone.delete({ where: { id } });
  } else {
    const [contracts, transacs] = await Promise.all([
      prisma.drugContract.count({ where: { crewId: id } }),
      prisma.activity.count({ where: { crewId: id } }),
    ]);
    if (contracts + transacs === 0) await prisma.crew.delete({ where: { id } });
  }
  changed('/gestion', 'layout');
}

export async function deleteCrew(formData: FormData) {
  await deleteUnused('crew', formData);
}

export async function deleteZone(formData: FormData) {
  await deleteUnused('zone', formData);
}
