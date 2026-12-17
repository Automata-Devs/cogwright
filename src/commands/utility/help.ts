import {
  ApplicationCommandOptionType,
  InteractionContextType,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';
import { type Category, type Command, defineCommand } from '#lib/command.ts';
import { embed } from '#lib/embeds.ts';
import { commands } from '../index.ts';

const CATEGORIES: Category[] = ['Moderation', 'Utility', 'Engagement', 'Configuration'];

/** Clickable mentions for a command (or each of its subcommands) plus its description. */
function describe(command: Command, deployedId?: string) {
  const json = command.data.toJSON();
  const mention = (path: string) => (deployedId ? `</${path}:${deployedId}>` : `\`/${path}\``);

  const paths = (json.options ?? []).flatMap((option) => {
    if (option.type === ApplicationCommandOptionType.Subcommand)
      return `${json.name} ${option.name}`;
    if (option.type === ApplicationCommandOptionType.SubcommandGroup) {
      return (option.options ?? []).map((sub) => `${json.name} ${option.name} ${sub.name}`);
    }
    return [];
  });

  return `${(paths.length ? paths : [json.name]).map(mention).join(' ')} · ${json.description}`;
}

export default defineCommand({
  category: 'Utility',
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('List the commands you can use.')
    .setContexts(InteractionContextType.Guild),

  async execute(interaction) {
    const deployed = new Map(
      interaction.client.application.commands.cache.map((c) => [c.name, c.id]),
    );
    const usable = [...commands.values()].filter((command) => {
      const required = command.data.toJSON().default_member_permissions;
      return !required || interaction.memberPermissions.has(BigInt(required));
    });

    const help = embed().setTitle('Commands');
    for (const category of CATEGORIES) {
      const lines = usable
        .filter((command) => command.category === category)
        .map((command) => describe(command, deployed.get(command.data.name)));
      if (lines.length) help.addFields({ name: category, value: lines.join('\n') });
    }

    return interaction.reply({ embeds: [help], flags: MessageFlags.Ephemeral });
  },
});
