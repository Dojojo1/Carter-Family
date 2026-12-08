import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyServiceToken } from '@carter-family/auth/service';
import type { ApiErrorResponse } from '@carter-family/contracts';

// À attacher explicitement aux futures routes interservices, jamais aux sondes publiques.
export function createServiceGuard(expectedCredential: string) {
  if (expectedCredential.length < 32) {
    throw new Error('Service credential must contain at least 32 characters');
  }
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const token = request.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!verifyServiceToken(token, expectedCredential)) {
      const response: ApiErrorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Service authentication required',
          requestId: request.id,
        },
      };
      return reply.header('www-authenticate', 'Bearer').code(401).send(response);
    }
  };
}
