import 'server-only';
import type {
  BotNotice,
  GreetingRequest,
  GreetingResponse,
  RecruitmentCloseRequest,
  RecruitmentDecideRequest,
  RecruitmentOpenedResponse,
  RecruitmentStepRequest,
  RecruitmentStepResponse,
  TicketActionResponse,
} from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { RECRUITMENT_FORM } from '@/config/recruitment-form';
import { colorNumber, fillMessage } from '@/utils/agenda-message';
import { sniffImage } from './images';
import { changed } from './live';
import {
  checkStep,
  isRecruiter,
  readAnswers,
  recapEmbed,
  ticketChannelName,
} from './recruitment-rules';
import { readSettings, roleList, type SettingKey } from './settings';

// Tickets de recrutement et messages d'arrivée et de départ (ADR 0035). Le bot pose les questions et
// gère les salons ; le site vérifie les réponses, décide des droits et garde les candidatures.

/** Un brouillon abandonné plus d'une heure est à recommencer. */
const DRAFT_TTL_MS = 60 * 60 * 1000;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const STEPS = RECRUITMENT_FORM.steps.length;

/** Une fenêtre du formulaire vient d'être validée sur Discord. */
export async function recordStep(
  prisma: Database,
  request: RecruitmentStepRequest,
  now = new Date(),
): Promise<RecruitmentStepResponse> {
  const settings = await readSettings(prisma);
  if (!settings.recruitCategoryId)
    return { status: 'disabled', message: 'Le recrutement n’est pas encore ouvert.' };
  const open = await prisma.application.findFirst({
    where: { discordUserId: request.userId, status: 'OPEN', channelId: { not: null } },
    select: { channelId: true },
  });
  if (open?.channelId) return { status: 'already-open', channelId: open.channelId };

  const checked = checkStep(RECRUITMENT_FORM, request.step, request.answers);
  if ('error' in checked) return { status: 'invalid', message: checked.error };

  const expired = new Date(now.getTime() - DRAFT_TTL_MS);
  let draft = await prisma.application.findFirst({
    where: { discordUserId: request.userId, status: 'DRAFT', updatedAt: { gt: expired } },
    orderBy: { updatedAt: 'desc' },
  });
  if (request.step === 0) {
    // Nouveau départ : les brouillons abandonnés (les siens, et ceux de plus d'un jour) partent.
    await prisma.application.deleteMany({
      where: {
        status: 'DRAFT',
        OR: [
          { discordUserId: request.userId },
          { updatedAt: { lt: new Date(now.getTime() - 24 * DRAFT_TTL_MS) } },
        ],
      },
    });
    draft = await prisma.application.create({
      data: { discordUserId: request.userId, discordName: request.userName, answers: {} },
    });
  } else if (!draft || draft.step !== request.step) {
    return { status: 'invalid', message: 'Formulaire expiré : recommence depuis le bouton.' };
  }

  const answers = { ...readAnswers(draft.answers), ...checked.answers };
  const next = request.step + 1;
  await prisma.application.update({
    where: { id: draft.id },
    data: { answers, step: next, discordName: request.userName },
  });
  if (next < STEPS) return { status: 'next', step: next };

  const past = await prisma.application.findMany({
    where: { discordUserId: request.userId, status: 'CLOSED' },
    orderBy: { createdAt: 'desc' },
    select: { createdAt: true, decision: true },
  });
  const roleIds = roleList(settings.recruitRoleIds);
  return {
    status: 'complete',
    applicationId: draft.id,
    channelName: ticketChannelName(answers.rpName ?? request.userName),
    categoryId: settings.recruitCategoryId,
    roleIds,
    content: [
      `<@${request.userId}> merci pour ta candidature ! Les recruteurs vont la lire ici.`,
      'Envoie une photo de ta carte d’identité dans ce salon.',
      roleIds.map((id) => `<@&${id}>`).join(' '),
    ]
      .filter(Boolean)
      .join('\n'),
    embed: recapEmbed(
      RECRUITMENT_FORM,
      { userId: request.userId, userName: request.userName, answers, past },
      colorNumber(settings.agendaColor),
    ),
  };
}

/** Le salon du ticket est créé : la candidature devient visible sur le site. */
export async function markOpened(
  prisma: Database,
  input: { applicationId: string; channelId: string },
  now = new Date(),
): Promise<RecruitmentOpenedResponse> {
  // Un seul ticket ouvert par personne : un second salon (deux clics à la fois) est refusé.
  const updated = await prisma.$transaction(async (tx) => {
    const draft = await tx.application.findFirst({
      where: { id: input.applicationId, status: 'DRAFT', step: STEPS },
      select: { discordUserId: true },
    });
    if (!draft) return 0;
    const open = await tx.application.count({
      where: { discordUserId: draft.discordUserId, status: 'OPEN' },
    });
    if (open > 0) return 0;
    const result = await tx.application.updateMany({
      where: { id: input.applicationId, status: 'DRAFT', step: STEPS },
      data: { status: 'OPEN', channelId: input.channelId, openedAt: now },
    });
    return result.count;
  });
  if (updated === 1) changed('/gestion/recrutement');
  return { recorded: updated === 1 };
}

async function openTicket(prisma: Database, channelId: string) {
  return prisma.application.findFirst({
    where: { channelId, status: 'OPEN' },
    select: { id: true, discordUserId: true },
  });
}

/** Accepter ou refuser : réservé aux rôles qui voient les tickets. */
export async function decide(
  prisma: Database,
  request: RecruitmentDecideRequest,
  now = new Date(),
): Promise<TicketActionResponse> {
  const ticket = await openTicket(prisma, request.channelId);
  if (!ticket) return { status: 'unknown' };
  const settings = await readSettings(prisma);
  if (!isRecruiter(roleList(settings.recruitRoleIds), request.roleIds))
    return { status: 'denied', message: 'Réservé aux recruteurs.' };
  await prisma.application.update({
    where: { id: ticket.id },
    data: { decision: request.decision, decidedByName: request.userName, decidedAt: now },
  });
  changed('/gestion/recrutement');
  return {
    status: 'ok',
    message:
      request.decision === 'ACCEPTED'
        ? `✅ Candidature **acceptée** par ${request.userName}.`
        : `❌ Candidature **refusée** par ${request.userName}.`,
  };
}

/** Fermeture par un recruteur ou par le candidat : la candidature est archivée avec ses messages. */
export async function closeTicket(
  prisma: Database,
  request: RecruitmentCloseRequest,
  now = new Date(),
): Promise<TicketActionResponse> {
  const ticket = await openTicket(prisma, request.channelId);
  if (!ticket) return { status: 'unknown' };
  const settings = await readSettings(prisma);
  const allowed =
    request.userId === ticket.discordUserId ||
    isRecruiter(roleList(settings.recruitRoleIds), request.roleIds);
  if (!allowed) return { status: 'denied', message: 'Réservé aux recruteurs et au candidat.' };

  // Les octets décident du format, jamais le type annoncé ; une photo illisible est ignorée.
  const photos = request.photos.flatMap((photo) => {
    const bytes = Buffer.from(photo.data, 'base64');
    const mime = bytes.length <= MAX_PHOTO_BYTES ? sniffImage(bytes) : null;
    return mime ? [{ mime, data: bytes }] : [];
  });
  await prisma.$transaction([
    prisma.application.update({
      where: { id: ticket.id },
      data: {
        status: 'CLOSED',
        channelId: null,
        transcript: request.transcript,
        closedByName: request.userName,
        closedAt: now,
      },
    }),
    ...photos.map((image) =>
      prisma.applicationPhoto.create({
        data: { application: { connect: { id: ticket.id } }, image: { create: image } },
      }),
    ),
  ]);
  changed('/gestion/recrutement');
  return {
    status: 'ok',
    message: `🔒 Ticket fermé par ${request.userName} : il est archivé sur le site.`,
  };
}

const GREETING_KEYS = {
  join: { channel: 'welcomeChannelId', title: 'welcomeTitle', body: 'welcomeBody' },
  leave: { channel: 'goodbyeChannelId', title: 'goodbyeTitle', body: 'goodbyeBody' },
} as const satisfies Record<string, Record<string, SettingKey>>;

/** Message d'arrivée ou de départ, ou null si son salon n'est pas réglé. */
export async function greeting(
  prisma: Database,
  request: GreetingRequest,
): Promise<GreetingResponse> {
  const settings = await readSettings(prisma);
  const keys = GREETING_KEYS[request.kind];
  const channelId = settings[keys.channel];
  if (!channelId) return { message: null };
  const text = fillMessage(
    { title: settings[keys.title], body: settings[keys.body] },
    { membre: `<@${request.userId}>`, nom: request.userName },
    request.kind === 'join' ? 'Bienvenue' : 'Au revoir',
  );
  return {
    message: {
      channelId,
      // Seule l'arrivée prévient la personne : elle est partie au départ.
      ...(request.kind === 'join' ? { mentionUserId: request.userId } : {}),
      embed: { ...text, color: colorNumber(settings.agendaColor), fields: [] },
    },
  };
}

const PANEL_REQUESTED_KEY = 'recruitPanelRequestedAt';
const PANEL_SENT_KEY = 'recruitPanelSentAt';

/** « Publier le bouton » dans Réglages : le bot le postera à son prochain passage. */
export async function requestRecruitPanel(prisma: Database, now = new Date()) {
  const value = now.toISOString();
  await prisma.setting.upsert({
    where: { key: PANEL_REQUESTED_KEY },
    create: { key: PANEL_REQUESTED_KEY, value },
    update: { value },
  });
}

/** Message avec le bouton de recrutement, remis une seule fois par demande. */
export async function claimRecruitPanel(
  prisma: Database,
  settings: Record<SettingKey, string>,
): Promise<BotNotice | null> {
  if (!settings.recruitPanelChannelId) return null;
  const rows = await prisma.setting.findMany({
    where: { key: { in: [PANEL_REQUESTED_KEY, PANEL_SENT_KEY] } },
  });
  const requested = rows.find((r) => r.key === PANEL_REQUESTED_KEY)?.value;
  const sent = rows.find((r) => r.key === PANEL_SENT_KEY);
  if (!requested || sent?.value === requested) return null;
  // Marqué avant d'être remis : une seconde demande simultanée ne le reposte pas.
  if (sent) {
    const updated = await prisma.setting.updateMany({
      where: { key: PANEL_SENT_KEY, value: sent.value },
      data: { value: requested },
    });
    if (updated.count !== 1) return null;
  } else {
    const created = await prisma.setting.createMany({
      data: [{ key: PANEL_SENT_KEY, value: requested }],
      skipDuplicates: true,
    });
    if (created.count !== 1) return null;
  }
  return {
    to: { type: 'channel', id: settings.recruitPanelChannelId },
    embed: {
      title: settings.recruitPanelTitle || 'Recrutement',
      description: settings.recruitPanelBody,
      color: colorNumber(settings.agendaColor),
    },
    button: { id: 'recruit:open', label: 'Candidater' },
  };
}

/** État du bouton pour Réglages : demandé et pas encore posté par le bot. */
export async function recruitPanelPending(prisma: Database): Promise<boolean> {
  const rows = await prisma.setting.findMany({
    where: { key: { in: [PANEL_REQUESTED_KEY, PANEL_SENT_KEY] } },
  });
  const requested = rows.find((r) => r.key === PANEL_REQUESTED_KEY)?.value;
  return Boolean(requested && rows.find((r) => r.key === PANEL_SENT_KEY)?.value !== requested);
}
