import 'server-only';
import { rulesAcceptRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { acceptRules } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Clic sur « J'accepte le règlement » : le rôle à donner (ADR 0038). */
export async function POST(request: Request) {
  return handleBotRequest(request, rulesAcceptRequestSchema, (_data, prisma) =>
    acceptRules(prisma),
  );
}
