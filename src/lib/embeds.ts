import { EmbedBuilder } from 'discord.js';

export const Color = {
  brand: 0xc08a3e,
  success: 0x3ba55d,
  warning: 0xfaa61a,
  danger: 0xed4245,
} as const;

export const embed = (description?: string, color: number = Color.brand) => {
  const builder = new EmbedBuilder().setColor(color);
  return description ? builder.setDescription(description) : builder;
};

export const success = (description: string) => embed(description, Color.success);
export const failure = (description: string) => embed(description, Color.danger);

export const truncate = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1)}…` : text;
