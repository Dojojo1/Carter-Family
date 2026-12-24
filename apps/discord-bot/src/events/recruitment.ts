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

import type {
  RecruitmentApplicationResponse,
  RecruitmentForm,
  RecruitmentStartResponse,
} from '@carter-family/contracts';

import type { ApiClient } from '../services/api-client.js';
import {
  buildTranscript,
  partDone,
  pickPhotos,
  readCustomId,
  TICKET_PREFIX,
  type TicketMessage,
} from '../services/recruitment.js';

type RecruitmentApi = Pick<
  ApiClient,
  | 'getRecruitmentForm'
  | 'startRecruitment'
  | 'recruitmentApplication'
  | 'reportRecruitmentOpened'
  | 'decideRecruitment'
  | 'closeRecruitment'
>;

/** Le formulaire est relu toutes les 10 minutes : une question changée sur le site arrive vite. */
const FORM_REFRESH_MS = 10 * 60_000;
/** Discord laisse 3 secondes pour ouvrir une fenêtre : le brouillon est relu dans ce délai. */
const DRAFT_READ_MS = 2_000;
const SITE_DOWN = 'Le site ne répond pas : réessaie dans une minute.';
/** Les petites réponses visibles par la personne seule s'effacent d'elles-mêmes. */
const NOTE_LIFETIME_MS = 30_000;

/** Efface la réponse visible par la personne seule après 30 secondes. */
function fadeReply(interaction: RepliableInteraction) {
  setTimeout(() => void interaction.deleteReply().catch(() => undefined), NOTE_LIFETIME_MS).unref();
}

/** Droits des personnes qui voient un ticket : lire, écrire, joindre une photo. */
const TICKET_ACCESS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.ReadMessageHistory,
];

type Answers = Record<string, string>;
type Reply = { content: string; components: ActionRowBuilder<ButtonBuilder>[] };

function nameOf(interaction: ButtonInteraction | ModalSubmitInteraction): string {
  const member = interaction.member;
  return (
    (member && 'displayName' in member ? member.displayName : null) ??
    interaction.user.globalName ??
    interaction.user.username
  ).slice(0, 100);
}

/**
 * Tickets de recrutement (ADR 0035, 0037) : « Candidater » ouvre tout de suite le salon privé ;
 * le candidat y remplit le formulaire partie par partie, enregistré à chaque fois sur le site, puis
 * l'envoie : le récapitulatif arrive avec les boutons Accepter, Refuser et Fermer. Le site décide
 * des droits.
 */
export function registerRecruitmentEvents(
  client: Client,
  guildId: string,
  api: RecruitmentApi,
  onError: (error: unknown) => void,
) {
  let form: RecruitmentForm | null = null;
  // Brouillon de chaque ticket, tel que le site l'a rendu : remis dans les fenêtres.
  const drafts = new Map<string, Answers>();
  // Réponses d'une partie refusée, remises dans la fenêtre pour ne pas tout retaper.
  const retry = new Map<string, Answers>();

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

  /** Fenêtre d'une partie, préremplie ; aucune case imposée : l'envoi vérifie les obligatoires. */
  function modal(step: number, answers: Answers): ModalBuilder | null {
    const page = form?.steps[step];
    if (!form || !page) return null;
    return new ModalBuilder()
      .setCustomId(`recruit:save:${step}`)
      .setTitle(page.title)
      .addLabelComponents(
        page.questions.map((q) => {
          const input = new TextInputBuilder()
            .setCustomId(q.id)
            .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
            .setRequired(false)
            .setMaxLength(q.maxLength);
          if (q.placeholder) input.setPlaceholder(q.placeholder);
          const value = answers[q.id];
          if (value) input.setValue(value.slice(0, q.maxLength));
          return new LabelBuilder().setLabel(q.label).setTextInputComponent(input);
        }),
      );
  }

  /**
   * Une partie à la fois : son état, « Remplir » (ou « Modifier ») pour ouvrir sa fenêtre,
   * « Précédent » et « Suivant » pour naviguer, et l'envoi une fois tout l'obligatoire rempli.
   */
  function panel(answers: Answers, step: number, message?: string): Reply {
    const steps = form?.steps ?? [];
    const last = Math.max(steps.length - 1, 0);
    const current = Math.min(Math.max(step, 0), last);
    const done = steps.map((_, i) => (form ? partDone(form, i, answers) : false));
    const filled = (form?.steps[current]?.questions ?? []).some((q) => answers[q.id]);
    const ready = steps.length > 0 && !done.includes(false);
    return {
      content: [
        message ? `⚠️ ${message}` : null,
        `**Partie ${current + 1}/${steps.length}** : ${done[current] ? '✅ complète' : '✏️ à compléter'}`,
        ready
          ? 'Tout est rempli : relis si tu veux, puis envoie ta candidature.'
          : 'Chaque partie est enregistrée dès que tu la valides : tu peux reprendre plus tard avec « Remplir le formulaire ».',
      ]
        .filter(Boolean)
        .join('\n'),
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`recruit:page:${current - 1}`)
            .setLabel('Précédent')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(current === 0),
          new ButtonBuilder()
            .setCustomId(`recruit:part:${current}`)
            .setLabel(filled ? 'Modifier' : 'Remplir')
            .setStyle(done[current] ? ButtonStyle.Secondary : ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId(`recruit:page:${current + 1}`)
            .setLabel('Suivant')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(current >= last),
          new ButtonBuilder()
            .setCustomId('recruit:send')
            .setLabel('Envoyer ma candidature')
            .setStyle(ButtonStyle.Success)
            .setDisabled(!ready),
        ),
      ],
    };
  }

  const text = (content: string): Reply => ({ content, components: [] });

  /** Réponse du site sur le formulaire, telle que le candidat la voit. */
  function formReply(
    channelId: string,
    result: RecruitmentApplicationResponse,
    step?: number,
  ): Reply {
    if (result.status === 'unknown') return text('Ce ticket n’est plus suivi par le site.');
    if (result.status === 'denied') return text(result.message);
    if (result.status === 'sent')
      return text('Ta candidature est envoyée : les recruteurs la lisent.');
    if (result.status === 'complete') return text('Candidature envoyée ✅');
    drafts.set(channelId, result.answers);
    // à la réouverture : la première partie à compléter
    const current = form;
    const firstOpen = current
      ? current.steps.findIndex((_, i) => !partDone(current, i, result.answers))
      : 0;
    return panel(result.answers, step ?? Math.max(firstOpen, 0), result.message);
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

  async function openTicket(interaction: ButtonInteraction) {
    try {
      await startTicket(interaction);
    } finally {
      if (interaction.deferred || interaction.replied) fadeReply(interaction);
    }
  }

  async function startTicket(interaction: ButtonInteraction) {
    const guild = interaction.guild;
    if (!guild || !client.user) return;
    const opened = openTicketOf(guild, interaction.user.id);
    if (opened) {
      await interaction.reply({
        content: `Tu as déjà un ticket ouvert : <#${opened}>. Attends qu’il soit fermé pour en ouvrir un autre.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let result: RecruitmentStartResponse;
    try {
      result = await api.startRecruitment({
        userId: interaction.user.id,
        userName: nameOf(interaction),
      });
    } catch (error) {
      onError(error);
      await interaction.editReply(SITE_DOWN);
      return;
    }
    if (result.status === 'already-open') {
      await interaction.editReply(
        `Tu as déjà un ticket ouvert : <#${result.channelId}>. Attends qu’il soit fermé pour en ouvrir un autre.`,
      );
      return;
    }
    if (result.status === 'disabled') {
      await interaction.editReply(result.message);
      return;
    }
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
      components: [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('ticket:form')
            .setLabel('Remplir le formulaire')
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId('ticket:close')
            .setLabel('Fermer')
            .setStyle(ButtonStyle.Secondary),
        ),
      ],
      allowedMentions: { users: [interaction.user.id] },
    });
    await interaction.editReply(`Ton ticket est ouvert : <#${channel.id}>.`);
  }

  /** « Remplir le formulaire » dans le ticket : les parties et ce qui reste à compléter. */
  async function showForm(interaction: ButtonInteraction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (!form) void refreshForm();
    try {
      const result = await api.recruitmentApplication({
        action: 'read',
        channelId: interaction.channelId,
        userId: interaction.user.id,
      });
      const reply = formReply(interaction.channelId, result);
      await interaction.editReply(reply);
      // un refus (pas le candidat, déjà envoyé) s'efface ; le formulaire reste
      if (reply.components.length === 0) fadeReply(interaction);
    } catch (error) {
      onError(error);
      await interaction.editReply(SITE_DOWN);
      fadeReply(interaction);
    }
  }

  /** « Précédent » ou « Suivant » : la partie demandée, sans rien enregistrer. */
  async function showPage(interaction: ButtonInteraction, step: number) {
    const channelId = interaction.channelId;
    const saved = drafts.get(channelId);
    if (saved) {
      await interaction.update(panel(saved, step));
      return;
    }
    await interaction.deferUpdate();
    try {
      const result = await api.recruitmentApplication({
        action: 'read',
        channelId,
        userId: interaction.user.id,
      });
      await interaction.editReply(formReply(channelId, result, step));
    } catch (error) {
      onError(error);
      await interaction.editReply(text(SITE_DOWN));
    }
  }

  async function showPart(interaction: ButtonInteraction, step: number) {
    const channelId = interaction.channelId;
    let saved = drafts.get(channelId);
    if (!saved) {
      // bot relancé depuis l'ouverture du panneau : brouillon relu, sinon la fenêtre l'effacerait
      const result = await api
        .recruitmentApplication(
          { action: 'read', channelId, userId: interaction.user.id },
          AbortSignal.timeout(DRAFT_READ_MS),
        )
        .catch(onError);
      if (result?.status !== 'draft') {
        await interaction.reply({
          ...(result ? formReply(channelId, result) : text(SITE_DOWN)),
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      saved = result.answers;
      drafts.set(channelId, saved);
    }
    const window = modal(step, { ...saved, ...retry.get(channelId) });
    if (!window) {
      void refreshForm();
      await interaction.reply({ content: SITE_DOWN, flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.showModal(window);
  }

  async function savePart(interaction: ModalSubmitInteraction, step: number) {
    if (!interaction.channelId || !interaction.isFromMessage()) return;
    const channelId = interaction.channelId;
    await interaction.deferUpdate();
    const answers: Answers = {};
    for (const q of form?.steps[step]?.questions ?? []) {
      try {
        answers[q.id] = interaction.fields.getTextInputValue(q.id);
      } catch {
        // question absente de la fenêtre (formulaire changé entre-temps)
      }
    }
    let result: RecruitmentApplicationResponse;
    try {
      result = await api.recruitmentApplication({
        action: 'save',
        channelId,
        userId: interaction.user.id,
        step,
        answers,
      });
    } catch (error) {
      onError(error);
      retry.set(channelId, answers);
      await interaction.editReply(panel(drafts.get(channelId) ?? {}, step, SITE_DOWN));
      return;
    }
    // partie refusée : on y reste ; enregistrée : on passe à la suivante
    const refused = result.status === 'draft' && Boolean(result.message);
    if (refused) retry.set(channelId, answers);
    else retry.delete(channelId);
    const lastStep = (form?.steps.length ?? 1) - 1;
    await interaction.editReply(
      formReply(channelId, result, refused ? step : Math.min(step + 1, lastStep)),
    );
  }

  /** « Envoyer ma candidature » : le récapitulatif est posté et les recruteurs prévenus. */
  async function sendApplication(interaction: ButtonInteraction) {
    const channel = interaction.channel;
    if (!channel?.isSendable() || channel.isDMBased()) return;
    await interaction.deferUpdate();
    let result: RecruitmentApplicationResponse;
    try {
      result = await api.recruitmentApplication({
        action: 'submit',
        channelId: channel.id,
        userId: interaction.user.id,
      });
    } catch (error) {
      onError(error);
      await interaction.editReply(
        panel(drafts.get(channel.id) ?? {}, (form?.steps.length ?? 1) - 1, SITE_DOWN),
      );
      return;
    }
    if (result.status === 'complete') {
      const roleIds = result.roleIds.filter((id) => channel.guild.roles.cache.has(id));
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
      drafts.delete(channel.id);
      retry.delete(channel.id);
      fadeReply(interaction);
    }
    await interaction.editReply(formReply(channel.id, result, (form?.steps.length ?? 1) - 1));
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
    fadeReply(interaction);
  }

  async function handle(interaction: Interaction) {
    if (interaction.guildId !== guildId) return;
    if (!interaction.isButton() && !interaction.isModalSubmit()) return;
    const action = readCustomId(interaction.customId);
    if (!action) return;
    if (interaction.isButton()) {
      if (action.kind === 'open') await openTicket(interaction);
      else if (action.kind === 'form') await showForm(interaction);
      else if (action.kind === 'part') await showPart(interaction, action.step);
      else if (action.kind === 'page') await showPage(interaction, action.step);
      else if (action.kind === 'send') await sendApplication(interaction);
      else if (action.kind === 'ticket') await ticketAction(interaction, action.action);
    } else if (action.kind === 'save') {
      await savePart(interaction, action.step);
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
