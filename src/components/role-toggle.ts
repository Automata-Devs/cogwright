import { MessageFlags } from 'discord.js';
import { defineComponent, UserError } from '#lib/command.ts';
import { success } from '#lib/embeds.ts';
import { unassignableReason } from '#lib/roles.ts';

export default defineComponent({
  prefix: 'role',

  async execute(interaction, [roleId]) {
    const role = roleId ? interaction.guild.roles.cache.get(roleId) : undefined;
    if (!role) throw new UserError('This role no longer exists.');

    // Re-check on every click: the role's permissions may have changed since the panel was posted.
    const reason = unassignableReason(role);
    if (reason) throw new UserError(`This role can't be self-assigned right now. ${reason}`);

    const { member } = interaction;
    const had = member.roles.cache.has(role.id);
    await (had ? member.roles.remove(role, 'Role panel') : member.roles.add(role, 'Role panel'));

    return interaction.reply({
      embeds: [success(had ? `Removed ${role}.` : `Added ${role}.`)],
      flags: MessageFlags.Ephemeral,
    });
  },
});
