import 'server-only';
import { recruitmentOpenedRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { markOpened } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le salon du ticket est créé (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentOpenedRequestSchema, (data, prisma) =>
    markOpened(prisma, data),
  );
}
