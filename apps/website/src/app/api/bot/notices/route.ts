import 'server-only';
import { z } from 'zod';
import { apiFailure, readBotRequest } from '@/server/bot-request';
import { claimBotNotices } from '@/server/bot-notices';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot vient chercher chaque minute les messages à poster : agenda et bilan (ADR 0022, 0023). */
export async function POST(request: Request) {
  const result = await readBotRequest(request, z.object({}));
  if (result.failure) return result.failure;
  try {
    return Response.json(await claimBotNotices(result.prisma));
  } catch {
    return apiFailure(503, 'DATABASE_UNAVAILABLE', 'Database unavailable.');
  }
}
