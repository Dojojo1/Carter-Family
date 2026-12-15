import 'server-only';
import {
  discordRolesSyncRequestSchema,
  type DiscordRolesSyncResponse,
} from '@carter-family/contracts';
import { revalidatePath } from 'next/cache';
import { handleBotRequest } from '@/server/bot-request';
import { syncDiscordRoles } from '@/server/discord-roles';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Le bot envoie la liste complète des rôles du serveur (ADR 0006). */
export async function PUT(request: Request) {
  return handleBotRequest(
    request,
    discordRolesSyncRequestSchema,
    async ({ roles }, prisma): Promise<DiscordRolesSyncResponse> => {
      await syncDiscordRoles(prisma, roles);
      revalidatePath('/gestion', 'layout');
      return { status: 'ok', roles: roles.length };
    },
  );
}
