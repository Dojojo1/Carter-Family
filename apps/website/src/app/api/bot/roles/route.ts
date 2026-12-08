import 'server-only';
import { randomUUID } from 'node:crypto';
import {
  discordRolesSyncRequestSchema,
  type DiscordRolesSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { getDatabase } from '@/server/database';
import { syncDiscordRoles } from '@/server/discord-roles';
import { verifyServiceToken } from '@/server/service-token';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 250 rôles d'au plus 100 caractères tiennent largement dans 64 Kio.
const MAX_BODY_BYTES = 64 * 1024;

function failure(status: number, code: string, message: string) {
  return Response.json({ error: { code, message, requestId: randomUUID() } }, { status });
}

/** Le bot envoie la liste complète des rôles du serveur (ADR 0006). */
export async function PUT(request: Request) {
  const header = request.headers.get('authorization') ?? '';
  const provided = header.startsWith('Bearer ') ? header.slice(7) : undefined;
  if (!verifyServiceToken(provided, process.env.API_SERVICE_CREDENTIAL ?? '')) {
    return failure(401, 'UNAUTHORIZED', 'Service credential required.');
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw) > MAX_BODY_BYTES) {
    return failure(413, 'PAYLOAD_TOO_LARGE', 'Request body too large.');
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return failure(400, 'INVALID_JSON', 'Request body must be JSON.');
  }
  const parsed = discordRolesSyncRequestSchema.safeParse(body);
  if (!parsed.success) return failure(400, 'INVALID_BODY', 'Invalid role list.');

  const database = getDatabase();
  if (!database) return failure(503, 'DATABASE_DISABLED', 'Database not configured.');
  try {
    await syncDiscordRoles(database.prisma, parsed.data.roles);
  } catch {
    return failure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
  revalidatePath('/gestion', 'layout');
  const response: DiscordRolesSyncResponse = { status: 'ok', roles: parsed.data.roles.length };
  return Response.json(response);
}
