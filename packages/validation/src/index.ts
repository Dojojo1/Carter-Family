import { z } from 'zod';
import type { ApiErrorResponse, HealthResponse, ReadinessResponse } from '@carter-family/contracts';

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('api'),
}) satisfies z.ZodType<HealthResponse>;

export const readinessResponseSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ready'),
    checks: z.object({ database: z.enum(['disabled', 'up']) }),
  }),
  z.object({
    status: z.literal('not_ready'),
    checks: z.object({ database: z.literal('down') }),
  }),
]) satisfies z.ZodType<ReadinessResponse>;

export const apiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    requestId: z.string().min(1),
  }),
}) satisfies z.ZodType<ApiErrorResponse>;

// Le futur stockage de déduplication reste une responsabilité transactionnelle de l'API.
export const idempotencyKeySchema = z
  .string()
  .min(16)
  .max(128)
  .regex(/^[A-Za-z0-9._:-]+$/);
