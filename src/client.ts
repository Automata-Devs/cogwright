import { ActivityType, Client, GatewayIntentBits, Options } from 'discord.js';

const keepSelf = () => (entity: { id: string; client: Client<true> }) =>
  entity.id !== entity.client.user.id;

export const createClient = () =>
  new Client({
    // GuildMembers (privileged) powers welcome messages and auto roles.
    // MessageContent is deliberately not requested: XP only needs to know a message exists.
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
    ],
    // Run every recommended shard in this process.
    shards: 'auto',
    allowedMentions: { parse: ['users'], repliedUser: false },
    presence: { activities: [{ name: '/help', type: ActivityType.Listening }] },
    // Only cache what the bot reads. Everything else is fetched on demand.
    makeCache: Options.cacheWithLimits({
      ...Options.DefaultMakeCacheSettings,
      MessageManager: 0,
      ReactionManager: 0,
      ReactionUserManager: 0,
      PresenceManager: 0,
      VoiceStateManager: 0,
      ThreadMemberManager: 0,
      GuildEmojiManager: 0,
      BaseGuildEmojiManager: 0,
      GuildStickerManager: 0,
      GuildScheduledEventManager: 0,
      GuildInviteManager: 0,
      GuildBanManager: 0,
      StageInstanceManager: 0,
      AutoModerationRuleManager: 0,
    }),
    sweepers: {
      ...Options.DefaultSweeperSettings,
      guildMembers: { interval: 900, filter: keepSelf },
      users: { interval: 900, filter: keepSelf },
    },
  });
