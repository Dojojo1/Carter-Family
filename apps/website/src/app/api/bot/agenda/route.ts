import 'server-only';
import { z } from 'zod';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { claimAgendaNotices } from '@/server/agenda-notices';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot vient chercher chaque minute les annonces et rappels d'agenda à poster (ADR 0022). */
export async function POST(request: Request) {
  const result = await readBotRequest(request, z.object({}));
  if (result.failure) return result.failure;
  try {
    return Response.json(await claimAgendaNotices(result.prisma));
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
}
