import { Events, GuildMember, MessageFlags, type Client, type Interaction } from 'discord.js';

import type { ApiClient } from '../services/api-client.js';
import { refusalOf } from '../services/action-server.js';

type RulesApi = Pick<ApiClient, 'acceptRules'>;

/** Les petites réponses visibles par la personne seule s'effacent d'elles-mêmes. */
const NOTE_LIFETIME_MS = 30_000;

/**
 * Bouton « J'accepte le règlement » (ADR 0038) : le site dit quel rôle donner, le bot le donne.
 * Personne d'autre que ce bouton ne le donne : le salon et les droits se règlent sur Discord.
 */
export function registerRulesEvents(
  client: Client,
  guildId: string,
  api: RulesApi,
  onError: (error: unknown) => void,
) {
  async function accept(interaction: Interaction) {
    if (interaction.guildId !== guildId || !interaction.isButton()) return;
    if (interaction.customId !== 'rules:accept' || !interaction.guild) return;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    setTimeout(
      () => void interaction.deleteReply().catch(() => undefined),
      NOTE_LIFETIME_MS,
    ).unref();

    let answer: string;
    try {
      const result = await api.acceptRules({ userId: interaction.user.id });
      if (result.status === 'disabled') {
        answer = result.message;
      } else {
        const member =
          interaction.member instanceof GuildMember
            ? interaction.member
            : await interaction.guild.members.fetch(interaction.user.id);
        if (member.roles.cache.has(result.roleId)) {
          answer = 'Tu as déjà accepté le règlement.';
        } else {
          await member.roles.add(result.roleId, 'Règlement accepté');
          answer = '✅ Règlement accepté : bienvenue !';
        }
      }
    } catch (error) {
      onError(error);
      answer =
        refusalOf(error) === 'MISSING_PERMISSIONS'
          ? 'Le bot ne peut pas donner ce rôle : préviens le staff.'
          : 'Quelque chose a échoué : réessaie dans une minute.';
    }
    await interaction.editReply(answer).catch(onError);
  }

  client.on(Events.InteractionCreate, (interaction) => {
    void accept(interaction).catch(onError);
  });
}
