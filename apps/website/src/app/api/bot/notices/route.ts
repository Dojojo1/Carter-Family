import 'server-only';
import { z } from 'zod';
import { claimBotNotices } from '@/server/bot-notices';
import { handleBotRequest } from '@/server/bot-request';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot vient chercher chaque minute les messages à poster (ADR 0022, 0023, 0024). */
export async function POST(request: Request) {
  return handleBotRequest(request, z.object({}), (_data, prisma) => claimBotNotices(prisma));
}
