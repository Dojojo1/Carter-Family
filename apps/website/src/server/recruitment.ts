import 'server-only';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  BotNotice,
  GreetingRequest,
  GreetingResponse,
  RecruitmentCloseRequest,
  RecruitmentDecideRequest,
  RecruitmentGoneResponse,
  RecruitmentOpenedResponse,
  RecruitmentApplicationRequest,
  RecruitmentApplicationResponse,
  RecruitmentStartRequest,
  RecruitmentStartResponse,
  RulesAcceptResponse,
  TicketActionResponse,
} from '@carter-family/contracts';
import type { Database } from '@carter-family/database';
import { RECRUITMENT_FORM } from '@/config/recruitment-form';
import { colorNumber } from '@/utils/agenda-message';
import { fillGreeting } from '@/utils/recruitment-message';
import { drawGreetingCard } from './greeting-card';
import { sniffImage } from './images';
import { changed } from './live';
import {
  checkComplete,
  checkStep,
  isRecruiter,
  readAnswers,
  recapEmbed,
  ticketChannelName,
} from './recruitment-rules';
import { readSettings, roleList, type SettingKey } from './settings';

// Tickets de recrutement et messages d'arrivée et de départ (ADR 0035). Le bot pose les questions et
// gère les salons ; le site vérifie les réponses, décide des droits et garde les candidatures.

/** Un salon jamais créé (bot coupé entre-temps) laisse une candidature à préparer : effacée après un jour. */
const STALE_DRAFT_MS = 24 * 60 * 60 * 1000;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Clic sur « Candidater » : le ticket est préparé, le formulaire se remplit ensuite dedans. */
export async function startApplication(
  prisma: Database,
  request: RecruitmentStartRequest,
  now = new Date(),
): Promise<RecruitmentStartResponse> {
  const settings = await readSettings(prisma);
  if (!settings.recruitCategoryId)
    return { status: 'disabled', message: 'Le recrutement n’est pas encore ouvert.' };
  const open = await prisma.application.findFirst({
    where: { discordUserId: request.userId, status: 'OPEN', channelId: { not: null } },
    select: { channelId: true },
  });
  if (open?.channelId) return { status: 'already-open', channelId: open.channelId };

  // Les siennes pas encore ouvertes, et celles de plus d'un jour, partent.
  await prisma.application.deleteMany({
    where: {
      status: 'DRAFT',
      OR: [
        { discordUserId: request.userId },
        { createdAt: { lt: new Date(now.getTime() - STALE_DRAFT_MS) } },
      ],
    },
  });
  const draft = await prisma.application.create({
    data: { discordUserId: request.userId, discordName: request.userName, answers: {} },
  });
  return {
    status: 'create',
    applicationId: draft.id,
    channelName: ticketChannelName(request.userName),
    categoryId: settings.recruitCategoryId,
    roleIds: roleList(settings.recruitRoleIds),
    content: [
      `<@${request.userId}> bienvenue dans ton ticket de recrutement !`,
      'Remplis le formulaire juste en dessous, et envoie une photo de ta carte d’identité dans ce salon.',
    ].join('\n'),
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
      where: { id: input.applicationId, status: 'DRAFT' },
      select: { discordUserId: true },
    });
    if (!draft) return 0;
    const open = await tx.application.count({
      where: { discordUserId: draft.discordUserId, status: 'OPEN' },
    });
    if (open > 0) return 0;
    const result = await tx.application.updateMany({
      where: { id: input.applicationId, status: 'DRAFT' },
      data: { status: 'OPEN', channelId: input.channelId, openedAt: now },
    });
    return result.count;
  });
  if (updated === 1) changed('/gestion/recrutement');
  return { recorded: updated === 1 };
}

/**
 * Formulaire rempli dans le ticket, par le candidat seul : chaque partie est gardée telle quelle
 * (même incomplète), l'envoi exige toutes les réponses obligatoires puis prévient les recruteurs.
 */
export async function applicationAction(
  prisma: Database,
  request: RecruitmentApplicationRequest,
  now = new Date(),
): Promise<RecruitmentApplicationResponse> {
  const ticket = await prisma.application.findFirst({
    where: { channelId: request.channelId, status: 'OPEN' },
    select: { id: true, discordUserId: true, discordName: true, answers: true, submittedAt: true },
  });
  if (!ticket) return { status: 'unknown' };
  if (ticket.discordUserId !== request.userId)
    return { status: 'denied', message: 'Seul le candidat remplit ce formulaire.' };
  if (ticket.submittedAt) return { status: 'sent' };
  let answers = readAnswers(ticket.answers);

  if (request.action === 'save') {
    const checked = checkStep(RECRUITMENT_FORM, request.step, request.answers, { draft: true });
    if ('error' in checked) return { status: 'draft', answers, message: checked.error };
    // la partie remplace ses anciennes réponses : une réponse effacée disparaît
    const own = new Set(RECRUITMENT_FORM.steps[request.step]?.questions.map((q) => q.id));
    answers = {
      ...Object.fromEntries(Object.entries(answers).filter(([id]) => !own.has(id))),
      ...checked.answers,
    };
    await prisma.application.update({ where: { id: ticket.id }, data: { answers } });
    changed('/gestion/recrutement');
    return { status: 'draft', answers };
  }
  if (request.action === 'read') return { status: 'draft', answers };

  const missing = checkComplete(RECRUITMENT_FORM, answers);
  if (missing) return { status: 'draft', answers, message: missing };
  const sent = await prisma.application.updateMany({
    where: { id: ticket.id, submittedAt: null },
    data: { submittedAt: now },
  });
  if (sent.count === 0) return { status: 'sent' };
  changed('/gestion/recrutement');

  const [settings, past] = await Promise.all([
    readSettings(prisma),
    prisma.application.findMany({
      where: { discordUserId: ticket.discordUserId, status: 'CLOSED' },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true, decision: true },
    }),
  ]);
  const roleIds = roleList(settings.recruitRoleIds);
  return {
    status: 'complete',
    roleIds,
    content: [
      `<@${ticket.discordUserId}> merci pour ta candidature ! Les recruteurs vont la lire ici.`,
      roleIds.map((id) => `<@&${id}>`).join(' '),
    ]
      .filter(Boolean)
      .join('\n'),
    embed: recapEmbed(
      RECRUITMENT_FORM,
      { userId: ticket.discordUserId, userName: ticket.discordName, answers, past },
      colorNumber(settings.agendaColor),
    ),
  };
}

/** Salon du ticket supprimé à la main : la candidature part aux archives, sans ses messages. */
export async function ticketGone(
  prisma: Database,
  input: { channelId: string },
  now = new Date(),
): Promise<RecruitmentGoneResponse> {
  const closed = await prisma.application.updateMany({
    where: { channelId: input.channelId, status: 'OPEN' },
    data: {
      status: 'CLOSED',
      channelId: null,
      closedByName: 'Salon supprimé sur Discord',
      closedAt: now,
    },
  });
  if (closed.count > 0) changed('/gestion/recrutement');
  return { closed: closed.count > 0 };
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
  join: {
    channel: 'welcomeChannelId',
    kicker: 'welcomeTitle',
    title: 'welcomeCardTitle',
    text: 'welcomeCardText',
  },
  leave: {
    channel: 'goodbyeChannelId',
    kicker: 'goodbyeTitle',
    title: 'goodbyeCardTitle',
    text: 'goodbyeCardText',
  },
} as const satisfies Record<string, Record<string, SettingKey>>;

interface Greeted {
  name: string;
  /** Identifiant Discord (@pseudo). */
  tag: string;
  avatar: Uint8Array | null;
  /** Nombre de membres et nom du serveur, envoyés par le bot. */
  memberCount: number | null;
  guildName: string | null;
}

const DAY = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/**
 * Carte d'arrivée ou de départ d'après Réglages : tout le texte est dans l'image, les mots entre
 * accolades ({nom}, {membres}…) y sont remplacés. Null si son salon n'est pas réglé.
 */
async function greetingCard(
  prisma: Database,
  settings: Record<SettingKey, string>,
  kind: GreetingRequest['kind'],
  who: Greeted,
) {
  const keys = GREETING_KEYS[kind];
  const channelId = settings[keys.channel];
  if (!channelId) return null;
  const values = {
    nom: who.name,
    pseudo: who.tag,
    membres: who.memberCount === null ? '' : String(who.memberCount),
    serveur: who.guildName ?? '',
    date: DAY.format(new Date()),
  };
  const fill = (text: string) => fillGreeting(text, values);
  const card = await drawGreetingCard({
    kicker: fill(settings[keys.kicker]),
    title: fill(settings[keys.title]),
    subtitle: fill(settings[keys.text]),
    footer: fill(settings.greetingCardFooter),
    avatar: who.avatar,
    name: who.name,
    background: await cardBackground(prisma),
    accent: settings.agendaColor,
  });
  return {
    channelId,
    image: {
      name: kind === 'join' ? 'bienvenue.png' : 'au-revoir.png',
      data: card.toString('base64'),
    },
  };
}

/** Fond de la carte : une photo de la banque au hasard, sinon une de celles livrées avec le site. */
async function cardBackground(prisma: Database): Promise<Uint8Array | null> {
  const photos = await prisma.sitePhoto.findMany({ select: { imageId: true } });
  const picked = photos[Math.floor(Math.random() * photos.length)];
  if (picked) {
    const image = await prisma.image.findUnique({
      where: { id: picked.imageId },
      select: { data: true },
    });
    if (image) return image.data;
  }
  return readFile(path.join(process.cwd(), 'public', 'images', 'gestion', 'famille-convoi.webp'))
    .then((bytes) => new Uint8Array(bytes))
    .catch(() => null);
}

/** Message d'arrivée ou de départ, ou null si son salon n'est pas réglé. */
export async function greeting(
  prisma: Database,
  request: GreetingRequest,
): Promise<GreetingResponse> {
  const settings = await readSettings(prisma);
  const avatar = request.avatar ? Buffer.from(request.avatar.data, 'base64') : null;
  const post = await greetingCard(prisma, settings, request.kind, {
    name: request.userName,
    tag: request.userTag ?? request.userName,
    // les octets décident du format, jamais le type annoncé
    avatar: avatar && sniffImage(avatar) ? avatar : null,
    memberCount: request.memberCount ?? null,
    guildName: request.guildName ?? null,
  });
  if (!post) return { message: null };
  // Seule l'arrivée prévient la personne (sa mention au-dessus de la carte) : au départ, elle est partie.
  return {
    message:
      request.kind === 'join'
        ? { ...post, content: `<@${request.userId}>`, mentionUserId: request.userId }
        : post,
  };
}

/**
 * Demandes faites dans Réglages et remises une seule fois au bot : publier le bouton de recrutement,
 * envoyer un test des messages d'arrivée et de départ. `value` change à chaque demande.
 */
const ONE_SHOTS = {
  panel: { requested: 'recruitPanelRequestedAt', sent: 'recruitPanelSentAt' },
  greetingTest: { requested: 'greetingTestRequestedAt', sent: 'greetingTestSentAt' },
  rules: { requested: 'rulesRequestedAt', sent: 'rulesSentAt' },
} as const;
type OneShot = keyof typeof ONE_SHOTS;

async function requestOnce(prisma: Database, kind: OneShot, value: string) {
  const key = ONE_SHOTS[kind].requested;
  await prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}

async function readOnce(prisma: Database, kind: OneShot) {
  const keys = ONE_SHOTS[kind];
  const rows = await prisma.setting.findMany({
    where: { key: { in: [keys.requested, keys.sent] } },
  });
  const requested = rows.find((r) => r.key === keys.requested)?.value;
  const sent = rows.find((r) => r.key === keys.sent);
  return { requested: requested && sent?.value !== requested ? requested : null, sent };
}

/** La demande en attente, marquée comme remise ; null s'il n'y en a pas ou si une autre l'a prise. */
async function claimOnce(prisma: Database, kind: OneShot): Promise<string | null> {
  const { requested, sent } = await readOnce(prisma, kind);
  if (!requested) return null;
  const key = ONE_SHOTS[kind].sent;
  // Marqué avant d'être remis : une seconde demande simultanée ne le reposte pas.
  const marked = sent
    ? await prisma.setting.updateMany({
        where: { key, value: sent.value },
        data: { value: requested },
      })
    : await prisma.setting.createMany({
        data: [{ key, value: requested }],
        skipDuplicates: true,
      });
  return marked.count === 1 ? requested : null;
}

/** « Publier le bouton » dans Réglages : le bot le postera à son prochain passage. */
export async function requestRecruitPanel(prisma: Database, now = new Date()) {
  await requestOnce(prisma, 'panel', now.toISOString());
}

/** État du bouton pour Réglages : demandé et pas encore posté par le bot. */
export async function recruitPanelPending(prisma: Database): Promise<boolean> {
  return Boolean((await readOnce(prisma, 'panel')).requested);
}

/** Couleur Discord du bouton (bleu si la valeur est illisible). */
function buttonStyle(value: string): 1 | 2 | 3 | 4 {
  const style = Number(value);
  return style === 2 || style === 3 || style === 4 ? style : 1;
}

/** Message avec le bouton de recrutement ; null sans salon. */
export function recruitPanelNotice(settings: Record<SettingKey, string>): BotNotice | null {
  if (!settings.recruitPanelChannelId) return null;
  return {
    to: { type: 'channel', id: settings.recruitPanelChannelId },
    embed: {
      title: settings.recruitPanelTitle || 'Recrutement',
      description: settings.recruitPanelBody,
      color: colorNumber(settings.agendaColor),
    },
    button: {
      id: 'recruit:open',
      label: settings.recruitButtonLabel || 'Candidater',
      style: buttonStyle(settings.recruitButtonStyle),
    },
  };
}

/** Le message du bouton pour le bot, remis une seule fois par demande. */
export async function claimRecruitPanel(
  prisma: Database,
  settings: Record<SettingKey, string>,
): Promise<BotNotice | null> {
  if (!settings.recruitPanelChannelId || !(await claimOnce(prisma, 'panel'))) return null;
  return recruitPanelNotice(settings);
}

/** Message du règlement avec son bouton (ADR 0038) ; null sans salon ou sans rôle. */
export function rulesNotice(settings: Record<SettingKey, string>): BotNotice | null {
  if (!settings.rulesChannelId || !settings.rulesRoleId) return null;
  return {
    to: { type: 'channel', id: settings.rulesChannelId },
    embed: {
      title: settings.rulesTitle || 'Règlement',
      description: settings.rulesBody,
      color: colorNumber(settings.agendaColor),
    },
    button: {
      id: 'rules:accept',
      label: settings.rulesButtonLabel || 'J’accepte le règlement',
      style: buttonStyle(settings.rulesButtonStyle),
    },
  };
}

/** « Publier le règlement » sans porte du bot : il le postera à son prochain passage. */
export async function requestRules(prisma: Database, now = new Date()) {
  await requestOnce(prisma, 'rules', now.toISOString());
}

/** Le message du règlement pour le bot, remis une seule fois par demande. */
export async function claimRules(
  prisma: Database,
  settings: Record<SettingKey, string>,
): Promise<BotNotice | null> {
  const notice = rulesNotice(settings);
  if (!notice || !(await claimOnce(prisma, 'rules'))) return null;
  return notice;
}

/** Rôle à donner à qui accepte le règlement : seul celui réglé sur le site. */
export async function acceptRules(prisma: Database): Promise<RulesAcceptResponse> {
  const { rulesRoleId } = await readSettings(prisma);
  return rulesRoleId
    ? { status: 'ok', roleId: rulesRoleId }
    : { status: 'disabled', message: 'Le règlement n’est pas encore réglé sur le site.' };
}

/** « Envoyer un test » : messages d'arrivée et de départ au nom de qui l'a demandé. */
export async function requestGreetingTest(prisma: Database, who: GreetingTester, now = new Date()) {
  await requestOnce(prisma, 'greetingTest', JSON.stringify({ at: now.toISOString(), ...who }));
}

export interface GreetingTester {
  name: string;
  discordUserId: string | null;
  avatarId: string | null;
}

/** Les deux messages de test, marqués « Test » ; la mention s'affiche sans prévenir personne. */
export async function greetingTestNotices(
  prisma: Database,
  settings: Record<SettingKey, string>,
  tester: GreetingTester,
): Promise<BotNotice[]> {
  const avatar = tester.avatarId
    ? await prisma.image.findUnique({ where: { id: tester.avatarId }, select: { data: true } })
    : null;
  // pas de serveur sous la main : nombre de membres et nom d'exemple
  const who = {
    name: tester.name,
    tag: tester.name.toLowerCase().replace(/\s+/g, ''),
    avatar: avatar?.data ?? null,
    memberCount: 123,
    guildName: 'Family Carter',
  };
  const notices: BotNotice[] = [];
  for (const kind of ['join', 'leave'] as const) {
    const post = await greetingCard(prisma, settings, kind, who);
    // le message de test n'autorise aucune mention : elle s'affiche sans prévenir
    const mention = kind === 'join' && tester.discordUserId ? ` <@${tester.discordUserId}>` : '';
    if (post)
      notices.push({
        to: { type: 'channel', id: post.channelId },
        content: `[Test]${mention}`,
        image: post.image,
      });
  }
  return notices;
}

/** Les messages de test pour le bot, remis une seule fois par demande. */
export async function claimGreetingTest(
  prisma: Database,
  settings: Record<SettingKey, string>,
): Promise<BotNotice[]> {
  if (!settings.welcomeChannelId && !settings.goodbyeChannelId) return [];
  const value = await claimOnce(prisma, 'greetingTest');
  if (!value) return [];
  let asked: Record<string, unknown> = {};
  try {
    asked = JSON.parse(value) as Record<string, unknown>;
  } catch {
    // demande illisible : nom d'exemple
  }
  const text = (key: string) => (typeof asked[key] === 'string' ? (asked[key] as string) : null);
  return greetingTestNotices(prisma, settings, {
    name: text('name') || 'Tony Vargas',
    discordUserId: text('discordUserId'),
    avatarId: text('avatarId'),
  });
}
