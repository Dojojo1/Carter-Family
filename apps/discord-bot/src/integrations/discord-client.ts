import { Client, GatewayIntentBits } from 'discord.js';

/**
 * `Guilds` pour les rôles ; `GuildMessages` et `MessageContent` (privilégié, à activer sur le
 * portail Discord) pour lire les embeds des salons registre.
 */
export function createDiscordClient() {
  return new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });
}
