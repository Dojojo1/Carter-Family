import { Client } from 'discord.js';

/** Aucun login ni enregistrement de commande dans cette phase. */
export function createDiscordClient() {
  // Aucun intent privilégié ne sera ajouté sans besoin fonctionnel validé.
  return new Client({ intents: [] });
}
