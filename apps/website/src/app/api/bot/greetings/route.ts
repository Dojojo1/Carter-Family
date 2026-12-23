import 'server-only';
import { greetingRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { greeting } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Arrivée ou départ d'un membre : le message et sa carte, d'après Réglages (ADR 0035). */
// L'avatar de la personne voyage avec la demande : 1,5 Mio au plus.
const MAX_GREETING_BYTES = 1536 * 1024;

export async function POST(request: Request) {
  return handleBotRequest(
    request,
    greetingRequestSchema,
    (data, prisma) => greeting(prisma, data),
    MAX_GREETING_BYTES,
  );
}
