import 'server-only';
import { recruitmentStartRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { startApplication } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Clic sur « Candidater » : le ticket est préparé avant le formulaire (ADR 0037). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentStartRequestSchema, (data, prisma) =>
    startApplication(prisma, data),
  );
}
