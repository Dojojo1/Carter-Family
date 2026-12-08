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
