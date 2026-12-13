import { and, desc, eq, gt, gte, isNull, lt, notExists, sql } from 'drizzle-orm';
import { env } from '$env/dynamic/private';
import { addDays, usDate } from '$lib/dates';
import { matchVideos, type MatchGame } from '$lib/match';
import type { SyncDetail } from '$lib/types';
import { CHANNEL, parseDurations, parsePlaylistPage, parseSearch, UPLOADS, type Upload } from '$lib/youtube';
import { db, schema } from './db';

const { game, team, video, syncRun } = schema;
const HOUR = 60 * 60 * 1000;
export const SEARCH_CAP = 10;

/** Calls the YouTube Data API and charges `cost` quota units to the run. The key never reaches an error message. */
async function youtube(
	path: string,
	params: Record<string, string>,
	cost: number,
	detail: SyncDetail
): Promise<unknown> {
	if (!env.YOUTUBE_API_KEY) throw new Error('YOUTUBE_API_KEY not configured');
	const url = new URL(`https://www.googleapis.com/youtube/v3/${path}`);
	url.search = new URLSearchParams({ ...params, key: env.YOUTUBE_API_KEY }).toString();
	detail.quota = (detail.quota ?? 0) + cost;
	const res = await fetch(url);
	if (!res.ok) throw new Error(`YouTube ${path} returned ${res.status}`);
	return res.json();
}

/**
 * Reads the uploads playlist newest first until a page reaches back past `stopBefore`, or for one
 * page when it is null, and never more than `cap` pages (1 quota unit each).
 */
async function walkUploads(stopBefore: Date | null, cap: number, detail: SyncDetail): Promise<Upload[]> {
	const all: Upload[] = [];
	let token: string | null = null;
	for (let page = 0; page < cap; page++) {
		const json = await youtube(
			'playlistItems',
			{ part: 'snippet,contentDetails', playlistId: UPLOADS, maxResults: '50', ...(token ? { pageToken: token } : {}) },
			1,
			detail
		);
		const { uploads, next } = parsePlaylistPage(json);
		all.push(...uploads);
		detail.pages = (detail.pages ?? 0) + 1;
		const oldest = uploads.at(-1)?.publishedAt;
		if (!next || !stopBefore || !oldest || oldest < stopBefore) break;
		token = next;
	}
	return all;
}

/**
 * Matches uploads to games and inserts new videos. With `games` given (a search for one game),
 * other games' highlights in the results are expected misses, so they are not reported.
 */
async function storeVideos(uploads: Upload[], detail: SyncDetail, games?: MatchGame[]): Promise<void> {
	detail.videosSeen = (detail.videosSeen ?? 0) + uploads.length;
	if (uploads.length === 0) return;
	const oldest = new Date(Math.min(...uploads.map((u) => u.publishedAt.getTime())));
	const [candidates, teams] = await Promise.all([
		games ??
			db
				.select({ id: game.id, date: game.date, tipUtc: game.tipUtc, homeId: game.homeId, awayId: game.awayId })
				.from(game)
				.where(gte(game.date, addDays(usDate(oldest), -2))),
		db.select().from(team)
	]);
	const { videos, unmatched } = matchVideos(uploads, candidates, teams);
	if (!games && unmatched.length) detail.unmatched = [...(detail.unmatched ?? []), ...unmatched.map((u) => u.title)];
	if (videos.length === 0) return;
	const inserted = await db.insert(video).values(videos).onConflictDoNothing().returning({ id: video.id });
	detail.videosMatched = (detail.videosMatched ?? 0) + inserted.length;
}

/** Fills `duration_s` for videos that lack it, 50 ids per call (1 quota unit each). */
async function fillDurations(detail: SyncDetail): Promise<void> {
	const missing = await db
		.select({ youtubeId: video.youtubeId })
		.from(video)
		.where(isNull(video.durationS))
		.limit(1000);
	for (let i = 0; i < missing.length; i += 50) {
		const ids = missing.slice(i, i + 50).map((m) => m.youtubeId);
		const seconds = parseDurations(
			await youtube('videos', { part: 'contentDetails', id: ids.join(','), maxResults: '50' }, 1, detail)
		);
		if (seconds.size === 0) continue;
		const rows = sql.join(
			[...seconds].map(([id, s]) => sql`(${id}, ${s}::int)`),
			sql`, `
		);
		await db.execute(
			sql`update video set duration_s = v.s from (values ${rows}) as v(id, s) where video.youtube_id = v.id`
		);
		detail.durations = (detail.durations ?? 0) + seconds.size;
	}
}

/**
 * The fallback for finals the playlist never matched: one search (100 quota units) per game, at
 * most `SEARCH_CAP` per run, only for finals that tipped more than 36 hours ago (and after
 * `newerThan` when given), and never for a game searched in the last 24 hours.
 */
async function searchMissing(newerThan: Date | null, detail: SyncDetail): Promise<void> {
	const now = Date.now();
	const [recent, missing, teams] = await Promise.all([
		db
			.select({ detail: syncRun.detail })
			.from(syncRun)
			.where(gt(syncRun.startedAt, new Date(now - 24 * HOUR))),
		db
			.select({ id: game.id, date: game.date, tipUtc: game.tipUtc, homeId: game.homeId, awayId: game.awayId })
			.from(game)
			.where(
				and(
					eq(game.status, 'final'),
					gte(game.seasonType, 2),
					lt(game.tipUtc, new Date(now - 36 * HOUR)),
					newerThan ? gt(game.tipUtc, newerThan) : undefined,
					notExists(
						db
							.select({ one: sql`1` })
							.from(video)
							.where(and(eq(video.gameId, game.id), eq(video.kind, 'full')))
					)
				)
			)
			.orderBy(desc(game.tipUtc))
			.limit(100),
		db.select().from(team)
	]);
	const searched = new Set(recent.flatMap((r) => r.detail?.searched ?? []));
	const targets = missing.filter((g) => !searched.has(g.id)).slice(0, SEARCH_CAP);
	const name = new Map(teams.map((t) => [t.id, t.name]));
	for (const g of targets) {
		(detail.searched ??= []).push(g.id);
		const json = await youtube(
			'search',
			{
				part: 'snippet',
				channelId: CHANNEL,
				type: 'video',
				maxResults: '10',
				q: `${name.get(g.awayId)} at ${name.get(g.homeId)} full game highlights`,
				publishedAfter: g.tipUtc.toISOString(),
				publishedBefore: new Date(g.tipUtc.getTime() + 96 * HOUR).toISOString()
			},
			100,
			detail
		);
		await storeVideos(parseSearch(json), detail, [g]);
	}
}

export interface VideoSyncOptions {
	/** Walk the playlist back past this time; null reads one page. */
	stopBefore: Date | null;
	pageCap: number;
	/** Only search for finals that tipped after this; null searches the whole table. */
	searchNewerThan: Date | null;
}

export async function syncVideos(opts: VideoSyncOptions, detail: SyncDetail): Promise<void> {
	await storeVideos(await walkUploads(opts.stopBefore, opts.pageCap, detail), detail);
	await fillDurations(detail);
	await searchMissing(opts.searchNewerThan, detail);
}

/** The tip time of the oldest final from the last 3 days that still lacks a full-game video. */
export async function oldestUnmatchedFinal(today: string): Promise<Date | null> {
	const [row] = await db
		.select({ tip: sql<Date>`min(${game.tipUtc})`.mapWith((v) => (v ? new Date(v) : null)) })
		.from(game)
		.where(
			and(
				eq(game.status, 'final'),
				gte(game.date, addDays(today, -3)),
				notExists(
					db
						.select({ one: sql`1` })
						.from(video)
						.where(and(eq(video.gameId, game.id), eq(video.kind, 'full')))
				)
			)
		);
	return row?.tip ?? null;
}
