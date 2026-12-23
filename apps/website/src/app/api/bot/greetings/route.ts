import 'server-only';
import { greetingRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { greeting } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Arrivée ou départ d'un membre : le message à poster, écrit d'après Réglages (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(request, greetingRequestSchema, (data, prisma) => greeting(prisma, data));
}
