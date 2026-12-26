import 'server-only';
import { recruitmentGoneRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { ticketGone } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Salon d'un ticket supprimé à la main sur Discord : la candidature est archivée (ADR 0037). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentGoneRequestSchema, (data, prisma) =>
    ticketGone(prisma, data),
  );
}
