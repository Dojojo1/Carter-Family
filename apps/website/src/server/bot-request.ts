import 'server-only';
import { randomUUID } from 'node:crypto';
import type { z } from 'zod';
import { getDatabase } from './database';
import { verifyServiceToken } from './service-token';

// Les requêtes du bot sont petites : 64 Kio suffisent, sauf la liste des membres (voir sa route).
const MAX_BODY_BYTES = 64 * 1024;

export function apiFailure(status: number, code: string, message: string) {
  return Response.json({ error: { code, message, requestId: randomUUID() } }, { status });
}

/**
 * Vérifie une requête du bot : credential de service, taille, JSON et contrat.
 * Renvoie la donnée validée et la base, ou la réponse d'erreur à renvoyer telle quelle.
 */
export async function readBotRequest<T extends z.ZodType>(
  request: Request,
  schema: T,
  maxBytes = MAX_BODY_BYTES,
) {
  const header = request.headers.get('authorization') ?? '';
  const provided = header.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!verifyServiceToken(provided, process.env.API_SERVICE_CREDENTIAL ?? '')) {
    return { failure: apiFailure(401, 'UNAUTHORIZED', 'Service credential required.') };
  }
  const raw = await request.text();
  if (Buffer.byteLength(raw) > maxBytes) {
    return { failure: apiFailure(413, 'PAYLOAD_TOO_LARGE', 'Request body too large.') };
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return { failure: apiFailure(400, 'INVALID_JSON', 'Request body must be JSON.') };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { failure: apiFailure(400, 'INVALID_BODY', 'Invalid request body.') };
  const database = getDatabase();
  if (!database)
    return { failure: apiFailure(503, 'DATABASE_DISABLED', 'Database not configured.') };
  return { data: parsed.data as z.infer<T>, prisma: database.prisma };
}
