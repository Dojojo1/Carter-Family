import 'server-only';
import { z } from 'zod';
import { RECRUITMENT_FORM } from '@/config/recruitment-form';
import { handleBotRequest } from '@/server/bot-request';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Questions du formulaire de recrutement, gardées par le bot pour ouvrir ses fenêtres (ADR 0035). */
export async function POST(request: Request) {
  return handleBotRequest(request, z.object({}), async () => RECRUITMENT_FORM);
}
