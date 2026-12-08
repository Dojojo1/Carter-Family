import { Events, type Client } from 'discord.js';

import type { createRoleSync } from '../services/role-sync.js';

/** Envoie les rôles à la connexion, puis à chaque rôle créé, modifié ou supprimé sur le serveur. */
export function registerRoleEvents(
  client: Client,
  guildId: string,
  sync: ReturnType<typeof createRoleSync>,
) {
  client.once(Events.ClientReady, () => void sync.syncNow());
  const onChange = (role: { guild: { id: string } }) => {
    if (role.guild.id === guildId) sync.schedule();
  };
  client.on(Events.GuildRoleCreate, onChange);
  client.on(Events.GuildRoleUpdate, onChange);
  client.on(Events.GuildRoleDelete, onChange);
}
