import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { healthResponseSchema, readinessResponseSchema } from '@carter-family/validation';

export interface DatabaseReadiness {
  checkReadiness(): Promise<void>;
  close(): Promise<void>;
}

export function registerTechnicalRoutes(app: FastifyInstance, database?: DatabaseReadiness) {
  const server = app.withTypeProvider<ZodTypeProvider>();
  server.get(
    '/health',
    {
      schema: {
        tags: ['technical'],
        summary: 'Process liveness',
        response: { 200: healthResponseSchema },
      },
    },
    () => ({ status: 'ok', service: 'api' }) as const,
  );

  server.get(
    '/ready',
    {
      schema: {
        tags: ['technical'],
        summary: 'Readiness of enabled dependencies',
        response: { 200: readinessResponseSchema, 503: readinessResponseSchema },
      },
    },
    async (_request, reply) => {
      if (!database) {
        return { status: 'ready', checks: { database: 'disabled' } } as const;
      }
      try {
        await database.checkReadiness();
        return { status: 'ready', checks: { database: 'up' } } as const;
      } catch {
        return reply.code(503).send({ status: 'not_ready', checks: { database: 'down' } } as const);
      }
    },
  );

  app.get(
    '/api/v1/openapi.json',
    {
      schema: { hide: true },
    },
    () => app.swagger(),
  );
}
