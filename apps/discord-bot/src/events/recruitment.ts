import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Events,
  LabelBuilder,
  MessageFlags,
  ModalBuilder,
  PermissionFlagsBits,
  TextInputBuilder,
  TextInputStyle,
  type ButtonInteraction,
  type Client,
  type Guild,
  type GuildTextBasedChannel,
  type Interaction,
  type ModalSubmitInteraction,
  type RepliableInteraction,
} from 'discord.js';

import type { RecruitmentForm, RecruitmentStepResponse } from '@carter-family/contracts';

import type { ApiClient } from '../services/api-client.js';
import {
  buildTranscript,
  pickPhotos,
  readCustomId,
  TICKET_PREFIX,
  type TicketMessage,
} from '../services/recruitment.js';

type RecruitmentApi = Pick<
  ApiClient,
  | 'getRecruitmentForm'
  | 'postRecruitmentStep'
  | 'reportRecruitmentOpened'
  | 'decideRecruitment'
  | 'closeRecruitment'
>;

/** Le formulaire est relu toutes les 10 minutes : une question changée sur le site arrive vite. */
const FORM_REFRESH_MS = 10 * 60_000;
const SITE_DOWN = 'Le site ne répond pas : réessaie dans une minute.';

/** Droits des personnes qui voient un ticket : lire, écrire, joindre une photo. */
const TICKET_ACCESS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.ReadMessageHistory,
];

/**
 * Tickets de recrutement (ADR 0035) : le bouton « Candidater » ouvre le formulaire en plusieurs
 * fenêtres ; le site vérifie chaque fenêtre, puis le bot crée le salon privé et y poste le
 * récapitulatif avec les boutons Accepter, Refuser et Fermer. Le site décide des droits.
 */
export function registerRecruitmentEvents(
  client: Client,
  guildId: string,
  api: RecruitmentApi,
  onError: (error: unknown) => void,
) {
  let form: RecruitmentForm | null = null;
  // Réponses de la dernière fenêtre refusée, remises dans la fenêtre pour ne pas tout retaper.
  const retry = new Map<string, Record<string, string>>();

  const refreshForm = () =>
    api
      .getRecruitmentForm()
      .then((value) => {
        form = value;
      })
      .catch(onError);
  client.once(Events.ClientReady, () => {
    void refreshForm();
    setInterval(() => void refreshForm(), FORM_REFRESH_MS).unref();
  });

  function modal(step: number, userId: string): ModalBuilder | null {
    const page = form?.steps[step];
    if (!form || !page) return null;
    const previous = retry.get(userId) ?? {};
    return new ModalBuilder()
      .setCustomId(`recruit:step:${step}`)
      .setTitle(page.title)
      .addLabelComponents(
        page.questions.map((q) => {
          const input = new TextInputBuilder()
            .setCustomId(q.id)
            .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
            .setRequired(q.required)
            .setMaxLength(q.maxLength);
          if (q.placeholder) input.setPlaceholder(q.placeholder);
          const value = previous[q.id];
          if (value) input.setValue(value.slice(0, q.maxLength));
          return new LabelBuilder().setLabel(q.label).setTextInputComponent(input);
        }),
      );
  }

  /** Un ticket ouvert par personne : vu tout de suite dans les salons connus du bot. */
  function openTicketOf(guild: Guild, userId: string): string | null {
    const own = guild.channels.cache.find(
      (channel) =>
        channel.type === ChannelType.GuildText &&
        channel.name.startsWith(TICKET_PREFIX) &&
        channel.permissionOverwrites.cache.has(userId),
    );
    return own?.id ?? null;
  }

  async function showStep(interaction: ButtonInteraction, step: number) {
    const opened = interaction.guild && openTicketOf(interaction.guild, interaction.user.id);
    if (opened) {
      await interaction.reply({
        content: `Tu as déjà un ticket ouvert : <#${opened}>. Attends qu’il soit fermé pour en ouvrir un autre.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const window = modal(step, interaction.user.id);
    if (!window) {
      void refreshForm();
      await interaction.reply({ content: SITE_DOWN, flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.showModal(window);
  }

  function continueRow(step: number, label: string) {
    return new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`recruit:next:${step}`)
        .setLabel(label)
        .setStyle(ButtonStyle.Primary),
    );
  }

  async function createTicket(
    interaction: ModalSubmitInteraction,
    result: Extract<RecruitmentStepResponse, { status: 'complete' }>,
  ) {
    const guild = interaction.guild;
    if (!guild || !client.user) return;
    // Un rôle supprimé de Discord ferait échouer la création du salon : il est laissé de côté.
    const roleIds = result.roleIds.filter((id) => guild.roles.cache.has(id));
    const channel = await guild.channels.create({
      name: result.channelName,
      type: ChannelType.GuildText,
      parent: result.categoryId,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
        { id: interaction.user.id, allow: TICKET_ACCESS },
        ...roleIds.map((id) => ({ id, allow: TICKET_ACCESS })),
        {
          id: client.user.id,
          allow: [
            ...TICKET_ACCESS,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.EmbedLinks,
          ],
        },
      ],
    });
    const recorded = await api
      .reportRecruitmentOpened(result.applicationId, channel.id)
      .catch((error: unknown) => {
        onError(error);
        return null;
      });
    if (!recorded?.recorded) {
      await channel.delete().catch(onError);
      await interaction.editReply(
        recorded ? 'Tu as déjà un ticket ouvert : attends qu’il soit fermé.' : SITE_DOWN,
      );
      return;
    }
    await channel.send({
      content: result.content,
      embeds: [result.embed],
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('ticket:accept')
            .setLabel('Accepter')
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId('ticket:refuse')
            .setLabel('Refuser')
            .setStyle(ButtonStyle.Danger),
          new ButtonBuilder()
            .setCustomId('ticket:close')
            .setLabel('Fermer')
            .setStyle(ButtonStyle.Secondary),
        ),
      ],
      allowedMentions: { users: [interaction.user.id], roles: roleIds },
    });
    await interaction.editReply(`Ton ticket est ouvert : <#${channel.id}>.`);
  }

  async function submitStep(interaction: ModalSubmitInteraction, step: number) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const questions = form?.steps[step]?.questions ?? [];
    const answers: Record<string, string> = {};
    for (const q of questions) {
      try {
        answers[q.id] = interaction.fields.getTextInputValue(q.id);
      } catch {
        // question facultative laissée vide
      }
    }
    const member = interaction.member;
    const userName = (
      (member && 'displayName' in member ? member.displayName : null) ??
      interaction.user.globalName ??
      interaction.user.username
    ).slice(0, 100);
    let result: RecruitmentStepResponse;
    try {
      result = await api.postRecruitmentStep({
        userId: interaction.user.id,
        userName,
        step,
        answers,
      });
    } catch (error) {
      onError(error);
      retry.set(interaction.user.id, answers);
      await interaction.editReply({
        content: SITE_DOWN,
        components: [continueRow(step, 'Réessayer')],
      });
      return;
    }
    const total = form?.steps.length ?? 1;
    if (result.status === 'invalid') {
      retry.set(interaction.user.id, answers);
      await interaction.editReply({
        content: result.message,
        components: [continueRow(step, 'Corriger')],
      });
      return;
    }
    retry.delete(interaction.user.id);
    if (result.status === 'next') {
      await interaction.editReply({
        content: `Partie ${step + 1}/${total} enregistrée.`,
        components: [continueRow(result.step, `Continuer (${result.step + 1}/${total})`)],
      });
    } else if (result.status === 'already-open') {
      await interaction.editReply(
        `Tu as déjà un ticket ouvert : <#${result.channelId}>. Attends qu’il soit fermé pour en ouvrir un autre.`,
      );
    } else if (result.status === 'disabled') {
      await interaction.editReply(result.message);
    } else {
      await createTicket(interaction, result);
    }
  }

  function roleIdsOf(interaction: ButtonInteraction): string[] {
    const roles = interaction.member?.roles;
    if (!roles) return [];
    return Array.isArray(roles) ? roles : [...roles.cache.keys()];
  }

  async function readTicket(channel: GuildTextBasedChannel) {
    const messages: TicketMessage[] = [];
    let before: string | undefined;
    while (messages.length < 500) {
      const page = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
      for (const m of page.values())
        messages.push({
          author: m.member?.displayName ?? m.author.username,
          bot: m.author.bot,
          createdAt: m.createdAt,
          content: m.content,
          attachments: [...m.attachments.values()].map((a) => ({
            url: a.url,
            contentType: a.contentType,
            size: a.size,
          })),
        });
      if (page.size < 100) break;
      before = page.lastKey();
    }
    const photos = await Promise.all(
      pickPhotos(messages).map(async (photo) => {
        const response = await fetch(photo.url, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) return null;
        const data = Buffer.from(await response.arrayBuffer()).toString('base64');
        return { mime: photo.mime as 'image/png' | 'image/jpeg' | 'image/webp', data };
      }),
    );
    return {
      transcript: buildTranscript(messages),
      photos: photos.filter((photo) => photo !== null),
    };
  }

  async function ticketAction(
    interaction: ButtonInteraction,
    action: 'accept' | 'refuse' | 'close',
  ) {
    const channel = interaction.channel;
    if (!channel || channel.isDMBased()) return;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const actor = {
      channelId: channel.id,
      userId: interaction.user.id,
      userName: (interaction.member && 'displayName' in interaction.member
        ? interaction.member.displayName
        : interaction.user.username
      ).slice(0, 100),
      roleIds: roleIdsOf(interaction).slice(0, 250),
    };
    try {
      const result =
        action === 'close'
          ? await api.closeRecruitment({ ...actor, ...(await readTicket(channel)) })
          : await api.decideRecruitment({
              ...actor,
              decision: action === 'accept' ? 'ACCEPTED' : 'REFUSED',
            });
      if (result.status === 'denied') {
        await interaction.editReply(result.message);
      } else if (result.status === 'unknown') {
        await interaction.editReply('Ce ticket n’est plus suivi par le site.');
      } else if (action === 'close') {
        // archivé sur le site : le salon peut partir
        await channel.delete().catch(onError);
      } else {
        await channel.send({ content: result.message, allowedMentions: { parse: [] } });
        await interaction.editReply('C’est noté.');
      }
    } catch (error) {
      onError(error);
      await interaction.editReply(SITE_DOWN).catch(onError);
    }
  }

  async function handle(interaction: Interaction) {
    if (interaction.guildId !== guildId) return;
    if (!interaction.isButton() && !interaction.isModalSubmit()) return;
    const action = readCustomId(interaction.customId);
    if (!action) return;
    if (interaction.isButton()) {
      if (action.kind === 'open') await showStep(interaction, 0);
      else if (action.kind === 'step') await showStep(interaction, action.step);
      else if (action.kind === 'ticket') await ticketAction(interaction, action.action);
    } else if (action.kind === 'submit') {
      await submitStep(interaction, action.step);
    }
  }

  client.on(Events.InteractionCreate, (interaction) => {
    void handle(interaction).catch(async (error: unknown) => {
      onError(error);
      const repliable = interaction as RepliableInteraction;
      if (!interaction.isRepliable()) return;
      const content = 'Quelque chose a échoué : réessaie, ou préviens un recruteur.';
      await (
        repliable.deferred || repliable.replied
          ? repliable.editReply(content)
          : repliable.reply({ content, flags: MessageFlags.Ephemeral })
      ).catch(() => undefined);
    });
  });
}
