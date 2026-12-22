import 'server-only';
import { botPostedNoticesRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { recordPostedNotices } from '@/server/event-messages';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot dit quels messages il a postés : le site les retient pour pouvoir les effacer (ADR 0028). */
export async function POST(request: Request) {
  return handleBotRequest(request, botPostedNoticesRequestSchema, (data, prisma) =>
    recordPostedNotices(prisma, data.posted),
  );
}
