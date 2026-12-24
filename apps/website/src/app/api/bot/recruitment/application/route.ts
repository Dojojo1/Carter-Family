import 'server-only';
import { recruitmentApplicationRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { applicationAction } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Formulaire rempli dans le ticket : lire, enregistrer une partie, envoyer (ADR 0037). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentApplicationRequestSchema, (data, prisma) =>
    applicationAction(prisma, data),
  );
}
