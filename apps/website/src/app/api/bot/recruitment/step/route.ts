import 'server-only';
import { recruitmentStepRequestSchema } from '@carter-family/contracts';
import { handleBotRequest } from '@/server/bot-request';
import { recordStep } from '@/server/recruitment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Une fenêtre du formulaire validée sur Discord (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(request, recruitmentStepRequestSchema, (data, prisma) =>
    recordStep(prisma, data),
  );
}
