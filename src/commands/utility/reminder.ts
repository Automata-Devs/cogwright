import {
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
  TimestampStyles,
  time,
} from 'discord.js';
import { defineCommand, UserError } from '#lib/command.ts';
import { parseDuration } from '#lib/duration.ts';
import { embed, success, truncate } from '#lib/embeds.ts';
import {
  createReminder,
  deleteReminder,
  listReminders,
  MAX_REMINDERS_PER_USER,
} from '#services/reminders.ts';

const MAX_DELAY_MS = 365 * 86_400_000;

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('reminder')
    .setDescription('Get reminded about something later.')
    .setContexts(InteractionContextType.Guild)
    .addSubcommand((sub) =>
      sub
        .setName('create')
        .setDescription('Set a reminder.')
        .addStringOption((o) =>
          o.setName('in').setDescription('When, e.g. 30m, 2h, 1d12h').setRequired(true),
        )
        .addStringOption((o) =>
          o
            .setName('message')
            .setDescription('What to remind you about')
            .setMaxLength(1000)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) => sub.setName('list').setDescription('Show your reminders.'))
    .addSubcommand((sub) =>
      sub
        .setName('delete')
        .setDescription('Delete a reminder.')
        .addIntegerOption((o) =>
          o.setName('id').setDescription('Reminder ID from /reminder list').setRequired(true),
        ),
    ),

  async execute(interaction) {
    const { options, user } = interaction;
    const flags = MessageFlags.Ephemeral;

    switch (options.getSubcommand()) {
      case 'create': {
        const delay = parseDuration(options.getString('in', true));
        if (!delay || delay > MAX_DELAY_MS) {
          throw new UserError('Use a duration like `30m`, `2h` or `1d12h`, up to a year.');
        }
        const reminder = await createReminder({
          guildId: interaction.guildId,
          channelId: interaction.channelId,
          userId: user.id,
          content: options.getString('message', true),
          dueAt: new Date(Date.now() + delay),
        });
        if (!reminder) {
          throw new UserError(
            `You already have ${MAX_REMINDERS_PER_USER} reminders. Delete some first.`,
          );
        }
        return interaction.reply({
          embeds: [
            success(`I'll remind you ${time(reminder.dueAt, TimestampStyles.RelativeTime)}.`),
          ],
          flags,
        });
      }

      case 'list': {
        const rows = await listReminders(user.id);
        const lines = rows.map(
          (r) =>
            `\`${r.id}\` ${time(r.dueAt, TimestampStyles.RelativeTime)}: ${truncate(r.content, 80)}`,
        );
        return interaction.reply({
          embeds: [embed(lines.join('\n') || 'You have no reminders.').setTitle('Your reminders')],
          flags,
        });
      }

      default: {
        const deleted = await deleteReminder(user.id, options.getInteger('id', true));
        if (!deleted) throw new UserError('No reminder of yours with that ID.');
        return interaction.reply({ embeds: [success('Reminder deleted.')], flags });
      }
    }
  },
});
