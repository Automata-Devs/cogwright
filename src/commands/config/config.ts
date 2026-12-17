import {
  ChannelType,
  channelMention,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  roleMention,
  SlashCommandBuilder,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { embed, success } from '#lib/embeds.ts';
import { assertAssignable } from '#lib/roles.ts';
import { listRewards, removeReward, setReward } from '#services/leveling.ts';
import { getSettings, updateSettings } from '#services/settings.ts';
import { DEFAULT_WELCOME } from '#services/welcome.ts';

const TEXT_CHANNELS = [ChannelType.GuildText, ChannelType.GuildAnnouncement] as const;

const channelOff = (id: string | null) => (id ? channelMention(id) : 'Off');

export default defineCommand({
  category: 'Configuration',
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configure the bot for this server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) => sub.setName('view').setDescription('Show the current configuration.'))
    .addSubcommand((sub) =>
      sub
        .setName('mod-log')
        .setDescription('Set where moderation cases are logged.')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Leave empty to disable')
            .addChannelTypes(...TEXT_CHANNELS),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('welcome')
        .setDescription('Greet new members.')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Leave empty to disable')
            .addChannelTypes(...TEXT_CHANNELS),
        )
        .addStringOption((o) =>
          o
            .setName('message')
            .setDescription('Placeholders: {user} {username} {server} {count}')
            .setMaxLength(1000),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('autorole')
        .setDescription('Give new members a role when they join.')
        .addRoleOption((o) => o.setName('role').setDescription('Leave empty to disable')),
    )
    .addSubcommand((sub) =>
      sub
        .setName('leveling')
        .setDescription('Configure XP and level-ups.')
        .addBooleanOption((o) =>
          o.setName('enabled').setDescription('Award XP for chatting').setRequired(true),
        )
        .addChannelOption((o) =>
          o
            .setName('announce_in')
            .setDescription('Where to announce level-ups (defaults to where they chatted)')
            .addChannelTypes(...TEXT_CHANNELS),
        ),
    )
    .addSubcommandGroup((group) =>
      group
        .setName('level-reward')
        .setDescription('Roles awarded for reaching a level.')
        .addSubcommand((sub) =>
          sub
            .setName('add')
            .setDescription('Award a role at a level.')
            .addIntegerOption((o) =>
              o
                .setName('level')
                .setDescription('Level')
                .setMinValue(1)
                .setMaxValue(500)
                .setRequired(true),
            )
            .addRoleOption((o) =>
              o.setName('role').setDescription('Role to award').setRequired(true),
            ),
        )
        .addSubcommand((sub) =>
          sub
            .setName('remove')
            .setDescription('Stop awarding a role at a level.')
            .addIntegerOption((o) =>
              o.setName('level').setDescription('Level').setMinValue(1).setRequired(true),
            ),
        ),
    ),

  async execute(interaction) {
    const { guildId, options } = interaction;
    const flags = MessageFlags.Ephemeral;
    const done = (message: string) => interaction.reply({ embeds: [success(message)], flags });

    switch (options.getSubcommandGroup() ?? options.getSubcommand()) {
      case 'view': {
        const [settings, rewards] = await Promise.all([getSettings(guildId), listRewards(guildId)]);
        return interaction.reply({
          embeds: [
            embed()
              .setTitle('Configuration')
              .addFields(
                { name: 'Mod log', value: channelOff(settings.modLogChannelId), inline: true },
                { name: 'Welcome', value: channelOff(settings.welcomeChannelId), inline: true },
                {
                  name: 'Auto role',
                  value: settings.autoRoleId ? roleMention(settings.autoRoleId) : 'Off',
                  inline: true,
                },
                {
                  name: 'Leveling',
                  value: settings.levelingEnabled
                    ? `On · announced ${settings.levelUpChannelId ? `in ${channelMention(settings.levelUpChannelId)}` : 'where they chat'}`
                    : 'Off',
                  inline: true,
                },
                {
                  name: 'Level rewards',
                  value:
                    rewards.map((r) => `Level ${r.level}: ${roleMention(r.roleId)}`).join('\n') ||
                    'None',
                },
                { name: 'Welcome message', value: settings.welcomeMessage ?? DEFAULT_WELCOME },
              ),
          ],
          flags,
        });
      }

      case 'mod-log': {
        const channel = options.getChannel('channel', false, TEXT_CHANNELS);
        await updateSettings(guildId, { modLogChannelId: channel?.id ?? null });
        return done(channel ? `Cases will be logged in ${channel}.` : 'Mod log disabled.');
      }

      case 'welcome': {
        const channel = options.getChannel('channel', false, TEXT_CHANNELS);
        const message = options.getString('message');
        await updateSettings(guildId, {
          welcomeChannelId: channel?.id ?? null,
          ...(message && { welcomeMessage: message }),
        });
        return done(
          channel ? `New members will be welcomed in ${channel}.` : 'Welcome messages disabled.',
        );
      }

      case 'autorole': {
        const role = options.getRole('role');
        if (role) assertAssignable(role, interaction.member);
        await updateSettings(guildId, { autoRoleId: role?.id ?? null });
        return done(role ? `New members will get ${role}.` : 'Auto role disabled.');
      }

      case 'leveling': {
        const enabled = options.getBoolean('enabled', true);
        const channel = options.getChannel('announce_in', false, TEXT_CHANNELS);
        await updateSettings(guildId, {
          levelingEnabled: enabled,
          levelUpChannelId: channel?.id ?? null,
        });
        return done(enabled ? 'Leveling enabled.' : 'Leveling disabled.');
      }

      case 'level-reward': {
        const level = options.getInteger('level', true);
        if (options.getSubcommand() === 'add') {
          const role = options.getRole('role', true);
          assertAssignable(role, interaction.member);
          await setReward(guildId, level, role.id);
          return done(`Members reaching level ${level} will get ${role}.`);
        }
        const [removed] = await removeReward(guildId, level);
        if (!removed) throw new UserError(`There is no reward at level ${level}.`);
        return done(`Removed the level ${level} reward.`);
      }

      default:
        throw new UserError('Unknown option.');
    }
  },
});
