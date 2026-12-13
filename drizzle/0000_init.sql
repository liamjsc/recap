CREATE TABLE "game" (
	"id" text PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"tip_utc" timestamp with time zone NOT NULL,
	"home_id" text NOT NULL,
	"away_id" text NOT NULL,
	"status" text NOT NULL,
	"home_score" integer,
	"away_score" integer,
	"home_record" text,
	"away_record" text,
	"headline" text,
	"label" text,
	"season" integer NOT NULL,
	"season_type" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_run" (
	"id" serial PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"ok" boolean,
	"detail" jsonb
);
--> statement-breakpoint
CREATE TABLE "team" (
	"id" text PRIMARY KEY NOT NULL,
	"abbr" text NOT NULL,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"full_name" text NOT NULL,
	"conference" text NOT NULL,
	"division" text NOT NULL,
	"color" text NOT NULL,
	"alt_color" text NOT NULL,
	"logo_url" text NOT NULL,
	CONSTRAINT "team_abbr_unique" UNIQUE("abbr")
);
--> statement-breakpoint
CREATE TABLE "video" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" text,
	"kind" text NOT NULL,
	"youtube_id" text NOT NULL,
	"title" text NOT NULL,
	"published_at" timestamp with time zone NOT NULL,
	"thumbnail_url" text NOT NULL,
	"duration_s" integer,
	"date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "video_youtube_id_unique" UNIQUE("youtube_id")
);
--> statement-breakpoint
ALTER TABLE "game" ADD CONSTRAINT "game_home_id_team_id_fk" FOREIGN KEY ("home_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game" ADD CONSTRAINT "game_away_id_team_id_fk" FOREIGN KEY ("away_id") REFERENCES "public"."team"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video" ADD CONSTRAINT "video_game_id_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."game"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_date_idx" ON "game" USING btree ("date");--> statement-breakpoint
CREATE INDEX "game_home_idx" ON "game" USING btree ("home_id","date");--> statement-breakpoint
CREATE INDEX "game_away_idx" ON "game" USING btree ("away_id","date");--> statement-breakpoint
CREATE INDEX "sync_run_started_idx" ON "sync_run" USING btree ("started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "video_game_kind_idx" ON "video" USING btree ("game_id","kind") WHERE "video"."game_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "video_top10_date_idx" ON "video" USING btree ("date") WHERE "video"."kind" = 'top10';