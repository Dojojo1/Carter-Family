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
      z.object({ id: discordSnowflakeSchema, lastMessageId: discordSnowflakeSchema.optional() }),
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
  /** Encadré Discord, prêt à poster. */
  embed: z.object({
    title: z.string().min(1).max(256),
    description: z.string().max(4000),
    color: z.number().int().min(0).max(0xffffff),
  }),
});
export type BotNotice = z.infer<typeof botNoticeSchema>;

export const botNoticesResponseSchema = z.object({
  notices: z.array(botNoticeSchema).max(200),
  /** Messages à effacer : ceux d'un événement supprimé (ADR 0028). */
  deletions: z.array(discordMessageSchema).max(100).default([]),
});
export type BotNoticesResponse = z.infer<typeof botNoticesResponseSchema>;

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
