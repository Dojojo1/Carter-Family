import 'server-only';
import { recruitmentCloseRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { closeTicket } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Trois photos de 8 Mo en base64 et 500 messages : 40 Mio au plus.
const MAX_CLOSE_BYTES = 40 * 1024 * 1024;

/** « Fermer » dans un ticket : messages et photos archivés sur le site (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(
    request,
    recruitmentCloseRequestSchema,
    (data, prisma) => closeTicket(prisma, data),
    MAX_CLOSE_BYTES,
  );
}
