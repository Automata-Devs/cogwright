import type { Command, Component } from '#lib/command.ts';
import roleToggle from '../components/role-toggle.ts';
import config from './config/config.ts';
import leaderboard from './engagement/leaderboard.ts';
import rank from './engagement/rank.ts';
import rolePanel from './engagement/role-panel.ts';
import ban from './moderation/ban.ts';
import caseCommand from './moderation/case.ts';
import kick from './moderation/kick.ts';
import purge from './moderation/purge.ts';
import timeout from './moderation/timeout.ts';
import unban from './moderation/unban.ts';
import untimeout from './moderation/untimeout.ts';
import warn from './moderation/warn.ts';
import about from './utility/about.ts';
import avatar from './utility/avatar.ts';
import help from './utility/help.ts';
import ping from './utility/ping.ts';
import reminder from './utility/reminder.ts';
import serverInfo from './utility/server-info.ts';
import userInfo from './utility/user-info.ts';

export const commands: ReadonlyMap<string, Command> = new Map(
  [
    ban,
    unban,
    kick,
    timeout,
    untimeout,
    warn,
    caseCommand,
    purge,
    help,
    ping,
    about,
    avatar,
    userInfo,
    serverInfo,
    reminder,
    rank,
    leaderboard,
    rolePanel,
    config,
  ].map((command) => [command.data.name, command]),
);

export const components: ReadonlyMap<string, Component> = new Map(
  [roleToggle].map((component) => [component.prefix, component]),
);
