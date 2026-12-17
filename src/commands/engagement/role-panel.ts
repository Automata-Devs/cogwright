import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  type Role,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { embed, success } from '#lib/embeds.ts';
import { assertAssignable } from '#lib/roles.ts';

const MAX_ROLES = 5;

const builder = new SlashCommandBuilder()
  .setName('role-panel')
  .setDescription('Post buttons that let members pick their own roles.')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .setContexts(InteractionContextType.Guild)
  .addStringOption((o) =>
    o.setName('title').setDescription('Panel title').setMaxLength(256).setRequired(true),
  )
  .addRoleOption((o) => o.setName('role_1').setDescription('A role to offer').setRequired(true));

for (let i = 2; i <= MAX_ROLES; i++) {
  builder.addRoleOption((o) => o.setName(`role_${i}`).setDescription('Another role to offer'));
}

builder
  .addStringOption((o) =>
    o.setName('description').setDescription('Text shown above the buttons').setMaxLength(2000),
  )
  .addChannelOption((o) =>
    o
      .setName('channel')
      .setDescription('Where to post it (defaults to here)')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
  );

export default defineCommand({
  category: 'Engagement',
  data: builder,

  async execute(interaction) {
    const { options } = interaction;
    const roles = new Map<string, Role>();
    for (let i = 1; i <= MAX_ROLES; i++) {
      const role = options.getRole(`role_${i}`);
      if (role) roles.set(role.id, role);
    }
    for (const role of roles.values()) assertAssignable(role, interaction.member);

    const channel =
      options.getChannel('channel', false, [
        ChannelType.GuildText,
        ChannelType.GuildAnnouncement,
      ]) ?? interaction.channel;
    if (!channel?.isSendable()) throw new UserError("I can't post in that channel.");

    // Role IDs live in the custom IDs, so panels need no database storage.
    const buttons = [...roles.values()].map((role) =>
      new ButtonBuilder()
        .setCustomId(`role:${role.id}`)
        .setLabel(role.name)
        .setStyle(ButtonStyle.Secondary),
    );

    await channel.send({
      embeds: [
        embed(
          options.getString('description') ?? 'Click a button to add or remove the role.',
        ).setTitle(options.getString('title', true)),
      ],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(buttons)],
    });

    return interaction.reply({
      embeds: [success(`Role panel posted in ${channel}.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
});
