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

// Ligne de registre d'entrepôt lue par le bot dans un salon Discord (ADR 0007).
export const registreMovementSchema = z.object({
  channelId: discordSnowflakeSchema,
  messageId: discordSnowflakeSchema,
  at: z.iso.datetime(),
  actorName: z.string().trim().min(1).max(80),
  kind: z.enum(['WITHDRAW', 'DEPOSIT']),
  quantity: z.number().int().min(1).max(1_000_000),
  itemName: z.string().trim().min(1).max(80),
});
export type RegistreMovement = z.infer<typeof registreMovementSchema>;

export const registreMovementResponseSchema = z.object({
  status: z.enum(['recorded', 'duplicate', 'ignored']),
});
export type RegistreMovementResponse = z.infer<typeof registreMovementResponseSchema>;
