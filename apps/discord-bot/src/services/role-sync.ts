import type { DiscordRole } from '@carter-family/contracts';

import { isTemporaryApiError, type ApiClient } from './api-client.js';

/** Ce que le bot lit d'un rôle Discord (sous-ensemble de `Role` de discord.js). */
export interface GuildRoleLike {
  id: string;
  name: string;
  color: number;
  position: number;
  managed: boolean;
}

/**
 * Rôles à envoyer au site : tous, sauf `@everyone` (même identifiant que le serveur)
 * et ceux gérés par une intégration (rôles des bots), jamais des grades.
 */
export function toDiscordRoles(roles: Iterable<GuildRoleLike>, guildId: string): DiscordRole[] {
  return [...roles]
    .filter((role) => role.id !== guildId && !role.managed)
    .sort((a, b) => b.position - a.position)
    .map(({ id, name, color, position }) => ({
      id,
      name: name.trim().slice(0, 100) || 'Sans nom',
      color,
      position,
    }));
}

interface RoleSyncOptions {
  api: Pick<ApiClient, 'putDiscordRoles'>;
  guildId: string;
  /** Lit les rôles actuels du serveur. */
  readRoles: () => Promise<Iterable<GuildRoleLike>>;
  onError: (error: unknown) => void;
  onSynced: (count: number) => void;
  /** Regroupe une rafale de changements (réorganisation des rôles) en un seul envoi. */
  delayMs?: number;
  /** Délai avant un nouvel essai quand le site est en panne passagère. */
  retryMs?: number;
}

/** Envoie la liste des rôles au site, au plus une fois par rafale de changements. */
export function createRoleSync({
  api,
  guildId,
  readRoles,
  onError,
  onSynced,
  delayMs = 2_000,
  retryMs = 30_000,
}: RoleSyncOptions) {
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function syncNow() {
    try {
      const roles = toDiscordRoles(await readRoles(), guildId);
      const result = await api.putDiscordRoles(roles);
      onSynced(result.roles);
    } catch (error) {
      onError(error);
      // Site en redémarrage : réessayer plus tard, sans retenir l'arrêt du bot.
      if (isTemporaryApiError(error)) wait(retryMs);
    }
  }

  function wait(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), ms);
    timer.unref();
  }

  return {
    syncNow,
    schedule() {
      wait(delayMs);
    },
    stop() {
      clearTimeout(timer);
    },
  };
}
