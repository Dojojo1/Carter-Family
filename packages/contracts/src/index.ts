import { z } from 'zod';

// Source unique des contrats HTTP : schémas Zod validés aux frontières, types déduits.

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('website'),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export const readinessResponseSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ready'),
    checks: z.object({ database: z.enum(['disabled', 'up']) }),
  }),
  z.object({
    status: z.literal('not_ready'),
    checks: z.object({ database: z.literal('down') }),
  }),
]);
export type ReadinessResponse = z.infer<typeof readinessResponseSchema>;

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    requestId: z.string().min(1),
  }),
});
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

// Le futur stockage de déduplication reste une responsabilité transactionnelle de l'API.
export const idempotencyKeySchema = z
  .string()
  .min(16)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);

// Rôles du serveur Discord envoyés par le bot (ADR 0006). Discord en autorise 250 au plus.
export const discordSnowflakeSchema = z.string().regex(/^\d{17,20}$/);

export const discordRoleSchema = z.object({
  id: discordSnowflakeSchema,
  name: z.string().trim().min(1).max(100),
  color: z.number().int().min(0).max(0xffffff),
  position: z.number().int().min(0).max(1000),
});
export type DiscordRole = z.infer<typeof discordRoleSchema>;

export const discordRolesSyncRequestSchema = z.object({
  roles: z
    .array(discordRoleSchema)
    .max(250)
    .refine((roles) => new Set(roles.map((role) => role.id)).size === roles.length),
});
export type DiscordRolesSyncRequest = z.infer<typeof discordRolesSyncRequestSchema>;

export const discordRolesSyncResponseSchema = z.object({
  status: z.literal('ok'),
  roles: z.number().int().min(0),
});
export type DiscordRolesSyncResponse = z.infer<typeof discordRolesSyncResponseSchema>;

// Membres du serveur et leurs rôles, envoyés par le bot : le site en tire grades et accès (ADR 0019).
export const discordMemberSchema = z.object({
  userId: discordSnowflakeSchema,
  roles: z.array(discordSnowflakeSchema).max(250),
});
export type DiscordMember = z.infer<typeof discordMemberSchema>;

export const discordMembersSyncRequestSchema = z.object({
  members: z
    .array(discordMemberSchema)
    .max(5000)
    .refine((members) => new Set(members.map((member) => member.userId)).size === members.length),
});
export type DiscordMembersSyncRequest = z.infer<typeof discordMembersSyncRequestSchema>;

export const discordMembersSyncResponseSchema = z.object({
  status: z.literal('ok'),
  /** Membres du site reliés à un compte Discord. */
  linked: z.number().int().min(0),
  /** Comptes dont l'accès vient d'être retiré. */
  revoked: z.number().int().min(0),
});
export type DiscordMembersSyncResponse = z.infer<typeof discordMembersSyncResponseSchema>;

// Salons texte du serveur, envoyés par le bot ; le site en tire les coffres (ADR 0014).
export const discordChannelSchema = z.object({
  id: discordSnowflakeSchema,
  name: z.string().trim().min(1).max(100),
});
export type DiscordChannel = z.infer<typeof discordChannelSchema>;

export const discordChannelsSyncRequestSchema = z.object({
  channels: z
    .array(discordChannelSchema)
    .max(500)
    .refine((channels) => new Set(channels.map((channel) => channel.id)).size === channels.length),
});
export type DiscordChannelsSyncRequest = z.infer<typeof discordChannelsSyncRequestSchema>;

export const discordChannelsSyncResponseSchema = z.object({
  status: z.literal('ok'),
  warehouses: z.number().int().min(0),
  /**
   * Salons reliés à un coffre, avec le dernier message de registre déjà enregistré : le bot lit ce
   * qui a été posté après (tout le salon s'il n'y en a pas).
   */
  warehouseChannels: z
    .array(
      z.object({
        id: discordSnowflakeSchema,
        lastMessageId: discordSnowflakeSchema.optional(),
        /** Dernier message relu par la vérification des coffres (ADR 0039). */
        checkedMessageId: discordSnowflakeSchema.optional(),
      }),
    )
    .max(500)
    .default([]),
});
export type DiscordChannelsSyncResponse = z.infer<typeof discordChannelsSyncResponseSchema>;

// Ligne de registre d'entrepôt lue par le bot dans un salon Discord (ADR 0007).
export const registreMovementSchema = z.object({
  channelId: discordSnowflakeSchema,
  messageId: discordSnowflakeSchema,
  at: z.iso.datetime(),
  actorName: z.string().trim().min(1).max(80),
  kind: z.enum(['WITHDRAW', 'DEPOSIT']),
  quantity: z.number().int().min(1).max(1_000_000),
  itemName: z.string().trim().min(1).max(80),
  /** Nom du salon (« entrepot-drogue-01 ») : sert à deviner la catégorie du coffre (ADR 0013). */
  channelName: z.string().trim().max(100).optional(),
});
export type RegistreMovement = z.infer<typeof registreMovementSchema>;

export const registreMovementResponseSchema = z.object({
  status: z.enum(['recorded', 'duplicate', 'ignored']),
});
export type RegistreMovementResponse = z.infer<typeof registreMovementResponseSchema>;

// Messages que le bot poste sur Discord : annonces et rappels d'agenda (ADR 0022), bilan du dimanche
// (ADR 0023), avertissements (ADR 0024). Le site écrit le message et choisit où il part ; il le
// marque comme envoyé en le remettant au bot : chacun n'est remis qu'une fois.
/** Message posté par le bot : son salon (ou sa conversation privée) et son identifiant. */
export const discordMessageSchema = z.object({
  channelId: discordSnowflakeSchema,
  messageId: discordSnowflakeSchema,
});
export type DiscordMessage = z.infer<typeof discordMessageSchema>;

/** Repère du site sur un message (« event:<id> ») : le bot le rend une fois le message posté. */
const noticeRefSchema = z.string().min(1).max(64);

/** Image PNG jointe à un message (carte d'arrivée ou de départ), en base64 : 8 Mo au plus. */
const attachedImageSchema = z.object({
  name: z.string().regex(/^[a-z0-9-]{1,40}\.png$/),
  data: z.string().min(1).max(11_200_000),
});

export const botNoticeSchema = z.object({
  /** Présent quand le site veut pouvoir effacer le message plus tard (ADR 0028). */
  ref: noticeRefSchema.optional(),
  /**
   * Salon du serveur, message privé à un membre, ou salon perso d'un membre : le salon de la
   * catégorie où il a ses propres permissions, sinon un message privé (ADR 0024).
   */
  to: z.discriminatedUnion('type', [
    z.object({ type: z.literal('channel'), id: discordSnowflakeSchema }),
    z.object({ type: z.literal('user'), id: discordSnowflakeSchema }),
    z.object({
      type: z.literal('personal'),
      id: discordSnowflakeSchema,
      categoryId: discordSnowflakeSchema.optional(),
    }),
  ]),
  /** Rôle mentionné au-dessus du message. Seuls ce rôle et `mentionUserId` peuvent être prévenus. */
  mentionRoleId: discordSnowflakeSchema.optional(),
  /** Membre mentionné au-dessus du message. */
  mentionUserId: discordSnowflakeSchema.optional(),
  /** Texte au-dessus de l'encadré (message d'arrivée ou de départ, ADR 0035). */
  content: z.string().min(1).max(2000).optional(),
  /** Encadré Discord, prêt à poster. Absent : le texte et l'image suffisent. */
  embed: z
    .object({
      title: z.string().min(1).max(256),
      description: z.string().max(4000),
      color: z.number().int().min(0).max(0xffffff),
    })
    .optional(),
  /** Image jointe (carte d'arrivée ou de départ), en base64. */
  image: attachedImageSchema.optional(),
  /** Bouton sous le message : ouvrir un ticket de recrutement (ADR 0035), accepter le règlement (ADR 0038). */
  button: z
    .object({
      id: z.enum(['recruit:open', 'rules:accept']),
      label: z.string().min(1).max(80),
      /** Couleur Discord : 1 bleu, 2 gris, 3 vert, 4 rouge (seules couleurs possibles). */
      style: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
    })
    .optional(),
});
export type BotNotice = z.infer<typeof botNoticeSchema>;

export const botNoticesResponseSchema = z.object({
  notices: z.array(botNoticeSchema).max(200),
  /** Messages à effacer : ceux d'un événement supprimé (ADR 0028). */
  deletions: z.array(discordMessageSchema).max(100).default([]),
  /** Relire tous les registres des coffres depuis le début (bouton du site, ADR 0039). */
  rereadRegistres: z.boolean().default(false),
});
export type BotNoticesResponse = z.infer<typeof botNoticesResponseSchema>;

/**
 * Ordre du site au bot, par sa porte privée (ADR 0036) : poster un message dans un salon. `nonce`
 * est transmis à Discord, qui ne publie qu'une fois un même ordre reçu deux fois.
 */
export const botPostActionSchema = z.object({
  nonce: z.string().regex(/^[a-z0-9]{1,25}$/),
  notice: botNoticeSchema,
});
export type BotPostAction = z.infer<typeof botPostActionSchema>;

export const botActionRefusalSchema = z.enum([
  'CHANNEL_UNAVAILABLE',
  'MISSING_PERMISSIONS',
  'DISCORD_ERROR',
]);
export type BotActionRefusal = z.infer<typeof botActionRefusalSchema>;

export const botActionResultSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), message: discordMessageSchema }),
  z.object({ ok: z.literal(false), refusal: botActionRefusalSchema }),
]);
export type BotActionResult = z.infer<typeof botActionResultSchema>;

/** Messages postés pour un repère : le site les retient pour pouvoir les effacer (ADR 0028). */
export const botPostedNoticesRequestSchema = z.object({
  posted: z
    .array(discordMessageSchema.extend({ ref: noticeRefSchema }))
    .min(1)
    .max(200),
});
export type BotPostedNoticesRequest = z.infer<typeof botPostedNoticesRequestSchema>;

export const botPostedNoticesResponseSchema = z.object({
  recorded: z.number().int().min(0),
});
export type BotPostedNoticesResponse = z.infer<typeof botPostedNoticesResponseSchema>;

// ───────── Recrutement et messages d'accueil (ADR 0035) ─────────

/** Encadré Discord avec des champs (récapitulatif d'une candidature). */
const embedSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(4000),
  color: z.number().int().min(0).max(0xffffff),
  fields: z
    .array(z.object({ name: z.string().min(1).max(256), value: z.string().min(1).max(1024) }))
    .max(25)
    .default([]),
});
export type BotEmbed = z.infer<typeof embedSchema>;

/** Une question d'une fenêtre Discord (limites de Discord : libellé 45, réponse 4000). */
export const recruitmentQuestionSchema = z.object({
  id: z.string().regex(/^[a-z][a-zA-Z0-9]{0,39}$/),
  label: z.string().min(1).max(45),
  style: z.enum(['short', 'paragraph']),
  placeholder: z.string().max(100).optional(),
  required: z.boolean(),
  maxLength: z.number().int().min(1).max(4000),
});
export type RecruitmentQuestion = z.infer<typeof recruitmentQuestionSchema>;

/** Le formulaire : jusqu'à 5 fenêtres de 5 questions au plus (limite de Discord). */
export const recruitmentFormSchema = z.object({
  steps: z
    .array(
      z.object({
        title: z.string().min(1).max(45),
        questions: z.array(recruitmentQuestionSchema).min(1).max(5),
      }),
    )
    .min(1)
    .max(5),
});
export type RecruitmentForm = z.infer<typeof recruitmentFormSchema>;

/** Salon de registre relu jusqu'à ce message : la vérification suivante reprend après (ADR 0039). */
export const registreCheckedRequestSchema = z.object({
  channelId: discordSnowflakeSchema,
  messageId: discordSnowflakeSchema,
});
export const registreCheckedResponseSchema = z.object({ saved: z.boolean() });
export type RegistreCheckedResponse = z.infer<typeof registreCheckedResponseSchema>;

/** Clic sur « J'accepte le règlement » : le site dit quel rôle donner (ADR 0038). */
export const rulesAcceptRequestSchema = z.object({ userId: discordSnowflakeSchema });
export type RulesAcceptRequest = z.infer<typeof rulesAcceptRequestSchema>;

export const rulesAcceptResponseSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('ok'), roleId: discordSnowflakeSchema }),
  /** Aucun rôle réglé sur le site. */
  z.object({ status: z.literal('disabled'), message: z.string().min(1).max(300) }),
]);
export type RulesAcceptResponse = z.infer<typeof rulesAcceptResponseSchema>;

/** Clic sur « Candidater » : le site prépare le ticket, le bot crée le salon. */
export const recruitmentStartRequestSchema = z.object({
  userId: discordSnowflakeSchema,
  userName: z.string().min(1).max(100),
});
export type RecruitmentStartRequest = z.infer<typeof recruitmentStartRequestSchema>;

export const recruitmentStartResponseSchema = z.discriminatedUnion('status', [
  /** La personne a déjà un ticket ouvert. */
  z.object({ status: z.literal('already-open'), channelId: discordSnowflakeSchema }),
  /** Recrutement pas réglé sur le site (catégorie des tickets). */
  z.object({ status: z.literal('disabled'), message: z.string().min(1).max(300) }),
  /** Salon à créer, avec le message d'accueil et le bouton du formulaire. */
  z.object({
    status: z.literal('create'),
    applicationId: z.string().min(1).max(64),
    channelName: z.string().regex(/^👤┃[a-z0-9-]{1,80}$/u),
    categoryId: discordSnowflakeSchema,
    roleIds: z.array(discordSnowflakeSchema).max(25),
    content: z.string().min(1).max(2000),
  }),
]);
export type RecruitmentStartResponse = z.infer<typeof recruitmentStartResponseSchema>;

/** Formulaire rempli dans le ticket : lire le brouillon, enregistrer une partie, envoyer. */
const applicationTarget = z.object({
  channelId: discordSnowflakeSchema,
  userId: discordSnowflakeSchema,
});
export const recruitmentApplicationRequestSchema = z.discriminatedUnion('action', [
  applicationTarget.extend({ action: z.literal('read') }),
  applicationTarget.extend({
    action: z.literal('save'),
    step: z.number().int().min(0).max(4),
    answers: z.record(z.string().max(40), z.string().max(4000)),
  }),
  applicationTarget.extend({ action: z.literal('submit') }),
]);
export type RecruitmentApplicationRequest = z.infer<typeof recruitmentApplicationRequestSchema>;

export const recruitmentApplicationResponseSchema = z.discriminatedUnion('status', [
  /** Salon inconnu du site, ou ticket fermé. */
  z.object({ status: z.literal('unknown') }),
  /** Seul le candidat remplit son formulaire. */
  z.object({ status: z.literal('denied'), message: z.string().min(1).max(300) }),
  /** Candidature déjà envoyée. */
  z.object({ status: z.literal('sent') }),
  /** Brouillon enregistré ; `message` dit ce qui est à corriger. */
  z.object({
    status: z.literal('draft'),
    answers: z.record(z.string().max(40), z.string().max(4000)),
    message: z.string().min(1).max(300).optional(),
  }),
  /** Candidature envoyée : le bot poste le récapitulatif et prévient les recruteurs. */
  z.object({
    status: z.literal('complete'),
    roleIds: z.array(discordSnowflakeSchema).max(25),
    content: z.string().min(1).max(2000),
    embed: embedSchema,
  }),
]);
export type RecruitmentApplicationResponse = z.infer<typeof recruitmentApplicationResponseSchema>;

export const recruitmentOpenedRequestSchema = z.object({
  applicationId: z.string().min(1).max(64),
  channelId: discordSnowflakeSchema,
});
export const recruitmentOpenedResponseSchema = z.object({ recorded: z.boolean() });
export type RecruitmentOpenedResponse = z.infer<typeof recruitmentOpenedResponseSchema>;

/** Salon d'un ticket supprimé à la main sur Discord : la candidature est archivée. */
export const recruitmentGoneRequestSchema = z.object({ channelId: discordSnowflakeSchema });
export const recruitmentGoneResponseSchema = z.object({ closed: z.boolean() });
export type RecruitmentGoneResponse = z.infer<typeof recruitmentGoneResponseSchema>;

/** Qui clique dans un ticket : le site décide s'il en a le droit d'après ses rôles. */
const ticketActorSchema = z.object({
  channelId: discordSnowflakeSchema,
  userId: discordSnowflakeSchema,
  userName: z.string().min(1).max(100),
  roleIds: z.array(discordSnowflakeSchema).max(250),
});
export type TicketActor = z.infer<typeof ticketActorSchema>;

export const recruitmentDecideRequestSchema = ticketActorSchema.extend({
  decision: z.enum(['ACCEPTED', 'REFUSED']),
});
export type RecruitmentDecideRequest = z.infer<typeof recruitmentDecideRequestSchema>;

/** Réponse à un clic dans un ticket : `message` est posté dans le salon, sinon montré à lui seul. */
export const ticketActionResponseSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('ok'), message: z.string().min(1).max(2000) }),
  z.object({ status: z.literal('denied'), message: z.string().min(1).max(300) }),
  z.object({ status: z.literal('unknown') }),
]);
export type TicketActionResponse = z.infer<typeof ticketActionResponseSchema>;

/** Photo jointe dans un ticket (carte d'identité), en base64 : 8 Mo au plus. */
export const ticketPhotoSchema = z.object({
  mime: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  data: z.string().min(1).max(11_200_000),
});
export type TicketPhoto = z.infer<typeof ticketPhotoSchema>;

export const recruitmentCloseRequestSchema = ticketActorSchema.extend({
  transcript: z
    .array(
      z.object({
        author: z.string().min(1).max(100),
        at: z.iso.datetime(),
        content: z.string().max(4000),
      }),
    )
    .max(500),
  photos: z.array(ticketPhotoSchema).max(3),
});
export type RecruitmentCloseRequest = z.infer<typeof recruitmentCloseRequestSchema>;

/** Arrivée ou départ d'un membre : le site écrit le message et choisit le salon. */
export const greetingRequestSchema = z.object({
  kind: z.enum(['join', 'leave']),
  userId: discordSnowflakeSchema,
  userName: z.string().min(1).max(100),
  /** Identifiant Discord (@pseudo), nombre de membres et nom du serveur : mots des cartes. */
  userTag: z.string().min(1).max(100).optional(),
  memberCount: z.number().int().min(0).max(10_000_000).optional(),
  guildName: z.string().min(1).max(100).optional(),
  /** Avatar Discord de la personne, pour la carte (256 px suffisent). */
  avatar: z
    .object({
      mime: z.enum(['image/png', 'image/jpeg', 'image/webp']),
      data: z.string().min(1).max(1_400_000),
    })
    .optional(),
});
export type GreetingRequest = z.infer<typeof greetingRequestSchema>;

export const greetingResponseSchema = z.object({
  message: z
    .object({
      channelId: discordSnowflakeSchema,
      mentionUserId: discordSnowflakeSchema.optional(),
      /** Mention au-dessus de la carte (une mention dans l'image ne prévient personne). */
      content: z.string().min(1).max(2000).optional(),
      image: attachedImageSchema.optional(),
    })
    .nullable(),
});
export type GreetingResponse = z.infer<typeof greetingResponseSchema>;
