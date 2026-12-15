import 'server-only';
import {
  discordMembersSyncRequestSchema,
  type DiscordMembersSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { handleBotRequest } from '@/server/bot-request';
import { accessRoleId, syncDiscordMembers } from '@/server/discord-members';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Jusqu'à 5 000 membres avec leurs rôles.
const MAX_MEMBERS_BYTES = 2 * 1024 * 1024;

/** Le bot envoie tous les membres du serveur et leurs rôles (ADR 0019). */
export async function PUT(request: Request) {
  return handleBotRequest(
    request,
    discordMembersSyncRequestSchema,
    async ({ members }, prisma): Promise<DiscordMembersSyncResponse> => {
      const summary = await syncDiscordMembers(prisma, members, accessRoleId(process.env));
      revalidatePath('/gestion', 'layout');
      return { status: 'ok', ...summary };
    },
    MAX_MEMBERS_BYTES,
  );
}
