import { Client, GatewayIntentBits } from 'discord.js';

/** `Guilds` suffit pour lire les rôles du serveur ; aucun intent privilégié. */
export function createDiscordClient() {
  return new Client({ intents: [GatewayIntentBits.Guilds] });
}
