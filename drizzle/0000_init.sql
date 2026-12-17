CREATE TYPE "public"."case_type" AS ENUM('warn', 'timeout', 'untimeout', 'kick', 'ban', 'unban');--> statement-breakpoint
CREATE TABLE "guild_settings" (
	"guild_id" bigint PRIMARY KEY NOT NULL,
	"mod_log_channel_id" bigint,
	"welcome_channel_id" bigint,
	"welcome_message" text,
	"auto_role_id" bigint,
	"leveling_enabled" boolean DEFAULT true NOT NULL,
	"level_up_channel_id" bigint,
	"case_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "level_rewards" (
	"guild_id" bigint NOT NULL,
	"level" integer NOT NULL,
	"role_id" bigint NOT NULL,
	CONSTRAINT "level_rewards_guild_id_level_pk" PRIMARY KEY("guild_id","level")
);
--> statement-breakpoint
CREATE TABLE "member_xp" (
	"guild_id" bigint NOT NULL,
	"user_id" bigint NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "member_xp_guild_id_user_id_pk" PRIMARY KEY("guild_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "mod_cases" (
	"guild_id" bigint NOT NULL,
	"case_number" integer NOT NULL,
	"type" "case_type" NOT NULL,
	"target_id" bigint NOT NULL,
	"moderator_id" bigint NOT NULL,
	"reason" text,
	"expires_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mod_cases_guild_id_case_number_pk" PRIMARY KEY("guild_id","case_number")
);
--> statement-breakpoint
CREATE TABLE "reminders" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "reminders_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"guild_id" bigint NOT NULL,
	"channel_id" bigint NOT NULL,
	"user_id" bigint NOT NULL,
	"content" text NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "member_xp_guild_id_xp_index" ON "member_xp" USING btree ("guild_id","xp" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "mod_cases_guild_id_target_id_index" ON "mod_cases" USING btree ("guild_id","target_id");--> statement-breakpoint
CREATE INDEX "reminders_due_at_index" ON "reminders" USING btree ("due_at");--> statement-breakpoint
CREATE INDEX "reminders_user_id_index" ON "reminders" USING btree ("user_id");