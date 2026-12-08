import type { FastifyInstance } from 'fastify';
import type { ApiErrorResponse } from '@carter-family/contracts';

export function registerErrorHandlers(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    const statusCode = readClientErrorStatus(error) ?? 500;
    const response: ApiErrorResponse = {
      error: {
        code: statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_REJECTED',
        message: statusCode === 500 ? 'Internal server error' : 'Request rejected',
        requestId: request.id,
      },
    };
    // Éviter error.message, error.stack et la charge utile dans tous les cas.
    request.log.error({ statusCode, errorCode: response.error.code }, 'Request failed');
    void reply.code(statusCode).send(response);
  });
  app.setNotFoundHandler((request, reply) => {
    const response: ApiErrorResponse = {
      error: { code: 'NOT_FOUND', message: 'Route not found', requestId: request.id },
    };
    void reply.code(404).send(response);
  });
}

function readClientErrorStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('statusCode' in error)) return undefined;
  const { statusCode } = error;
  return typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500
    ? statusCode
    : undefined;
}
