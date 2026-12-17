import type {
  ButtonInteraction,
  ChatInputCommandInteraction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from 'discord.js';

export type Category = 'Moderation' | 'Utility' | 'Engagement' | 'Configuration';

export interface Command {
  category: Category;
  data: { name: string; toJSON(): RESTPostAPIChatInputApplicationCommandsJSONBody };
  execute(interaction: ChatInputCommandInteraction<'cached'>): Promise<unknown>;
}

/** Handles buttons whose custom ID is `<prefix>:<...args>`. */
export interface Component {
  prefix: string;
  execute(interaction: ButtonInteraction<'cached'>, args: string[]): Promise<unknown>;
}

export const defineCommand = (command: Command) => command;
export const defineComponent = (component: Component) => component;

/** An expected failure whose message is safe to show the user as-is. */
export class UserError extends Error {}
