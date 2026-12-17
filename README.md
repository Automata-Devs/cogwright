# Cogwright

Moderation, utility and engagement for Discord servers. Built by **Automata Devs**.

## Features

- **Moderation**: ban, kick, timeout and warn with numbered cases, a mod log channel, DM notices and role-hierarchy checks.
- **Utility**: user and server info, avatars, reminders and a `/help` that only lists commands you can use.
- **Engagement**: XP and levels, leaderboards, level-up role rewards, welcome messages, an auto role and self-assign role panels.

## Commands

| Category      | Commands                                                                                                                                          |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Moderation    | `/ban` `/unban` `/kick` `/timeout` `/untimeout` `/warn` `/case view` `/case list` `/purge`                                                        |
| Utility       | `/help` `/ping` `/about` `/avatar` `/user-info` `/server-info` `/reminder create` `/reminder list` `/reminder delete`                             |
| Engagement    | `/rank` `/leaderboard` `/role-panel`                                                                                                              |
| Configuration | `/config view` `/config mod-log` `/config welcome` `/config autorole` `/config leveling` `/config level-reward add` `/config level-reward remove` |

Moderation and configuration commands are hidden from members without the matching permission. Server admins can adjust who sees them under **Server Settings → Integrations**.

## Stack

[Node.js 26](https://nodejs.org) runs TypeScript directly, so there is no build step. Plus [discord.js 14](https://discord.js.org), [PostgreSQL](https://www.postgresql.org) with [Drizzle ORM](https://orm.drizzle.team), [pino](https://getpino.io) for logging and [Biome](https://biomejs.dev) for linting and formatting.

## Getting started

You need Node.js 26+ and Docker (or your own PostgreSQL 16+).

1. Create an application in the [Discord Developer Portal](https://discord.com/developers/applications). Under **Bot**, copy the token and enable the **Server Members** intent.
2. Configure and start:

   ```sh
   cp .env.example .env        # fill in DISCORD_TOKEN (and DEV_GUILD_ID for testing)
   docker compose up -d db
   npm install --include=dev
   npm run commands:deploy
   npm run dev
   ```

Migrations run automatically on startup. With `DEV_GUILD_ID` set, commands deploy to that server only and update instantly. Without it they deploy globally.

## Production

```sh
docker compose up -d --build
docker compose run --rm bot node src/scripts/deploy-commands.ts   # after command changes
```

Set `POSTGRES_PASSWORD` in `.env` before the first start.

### Panel hosts (Pterodactyl, Bot-hosting.net and similar)

- Set the startup file to `src/index.ts`.
- Upload `.env` with the file manager or set the variables in the panel. Never commit it.
- `DATABASE_URL` must point to a PostgreSQL database, for example a free one from [Neon](https://neon.tech) or [Supabase](https://supabase.com).
- `npm install` skips dev tooling by default (see `.npmrc`), which keeps installs within small memory limits.

## Scripts

| Script                    | Description                                           |
| ------------------------- | ----------------------------------------------------- |
| `npm run dev`             | Start with auto-reload                                |
| `npm start`               | Start                                                 |
| `npm run commands:deploy` | Register slash commands with Discord                  |
| `npm run db:generate`     | Create a migration from changes to `src/db/schema.ts` |
| `npm run db:studio`       | Browse the database                                   |
| `npm run check`           | Lint, typecheck and test (same as CI)                 |
| `npm run format`          | Format and fix lint issues                            |

## Project structure

```
src/
├── commands/      Slash commands, one file each, grouped by category
│   └── index.ts   Command and component registry
├── components/    Button handlers, routed by custom ID prefix
├── events/        Gateway event listeners
├── services/      Business logic and database access
├── lib/           Shared helpers
├── db/            Schema and client
├── scripts/       One-off CLI scripts
├── client.ts      Client options (intents, caching, sharding)
├── env.ts         Environment variables
└── index.ts       Entry point
drizzle/           Generated SQL migrations
test/              Unit tests (node:test)
```

To add a command, create a file in `src/commands/<category>/`, add it to `src/commands/index.ts` and run `npm run commands:deploy`.

## Scaling and verification

- **Sharding**: the client runs Discord's recommended shard count in one process. That process serves a guild's events and its interactions, so the in-memory settings cache stays consistent if you later split shards across processes. The reminder queue uses `FOR UPDATE SKIP LOCKED` and is safe to run on several instances.
- **Memory**: messages, presences, reactions, emojis and other unused structures are not cached. Members and users are swept every 15 minutes.
- **Intents**: only `Server Members` is privileged. It powers welcome messages and auto roles. `Message Content` is not used: XP only counts messages and never reads them.
- **Policies**: [`PRIVACY.md`](PRIVACY.md) and [`TERMS.md`](TERMS.md) can be linked from the Developer Portal.

## License

Proprietary. Copyright © 2026 Automata Devs. All rights reserved. See [`LICENSE`](LICENSE).
