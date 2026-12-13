import { sql } from 'drizzle-orm';
import {
	boolean,
	date,
	index,
	integer,
	jsonb,
	pgTable,
	serial,
	text,
	timestamp,
	uniqueIndex
} from 'drizzle-orm/pg-core';
import type { Conference, GameStatus, SyncDetail, SyncKind, VideoKind } from '../../types';

export const team = pgTable('team', {
	id: text('id').primaryKey(),
	abbr: text('abbr').notNull().unique(),
	name: text('name').notNull(),
	location: text('location').notNull(),
	fullName: text('full_name').notNull(),
	conference: text('conference').$type<Conference>().notNull(),
	division: text('division').notNull(),
	color: text('color').notNull(),
	altColor: text('alt_color').notNull(),
	logoUrl: text('logo_url').notNull()
});

export const game = pgTable(
	'game',
	{
		id: text('id').primaryKey(),
		date: date('date').notNull(),
		tipUtc: timestamp('tip_utc', { withTimezone: true }).notNull(),
		homeId: text('home_id')
			.notNull()
			.references(() => team.id),
		awayId: text('away_id')
			.notNull()
			.references(() => team.id),
		status: text('status').$type<GameStatus>().notNull(),
		homeScore: integer('home_score'),
		awayScore: integer('away_score'),
		homeRecord: text('home_record'),
		awayRecord: text('away_record'),
		headline: text('headline'),
		label: text('label'),
		season: integer('season').notNull(),
		seasonType: integer('season_type').notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		index('game_date_idx').on(t.date),
		index('game_home_idx').on(t.homeId, t.date),
		index('game_away_idx').on(t.awayId, t.date)
	]
);

export const video = pgTable(
	'video',
	{
		id: serial('id').primaryKey(),
		gameId: text('game_id').references(() => game.id),
		kind: text('kind').$type<VideoKind>().notNull(),
		youtubeId: text('youtube_id').notNull().unique(),
		title: text('title').notNull(),
		publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
		thumbnailUrl: text('thumbnail_url').notNull(),
		durationS: integer('duration_s'),
		date: date('date').notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(t) => [
		uniqueIndex('video_game_kind_idx')
			.on(t.gameId, t.kind)
			.where(sql`${t.gameId} is not null`),
		uniqueIndex('video_top10_date_idx')
			.on(t.date)
			.where(sql`${t.kind} = 'top10'`)
	]
);

export const syncRun = pgTable(
	'sync_run',
	{
		id: serial('id').primaryKey(),
		kind: text('kind').$type<SyncKind>().notNull(),
		startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
		finishedAt: timestamp('finished_at', { withTimezone: true }),
		ok: boolean('ok'),
		detail: jsonb('detail').$type<SyncDetail>()
	},
	(t) => [index('sync_run_started_idx').on(t.startedAt)]
);
