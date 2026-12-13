import { eq, sql } from 'drizzle-orm';
import { addDays, compact, dateRange, usDate } from '$lib/dates';
import { ESPN, parseScoreboard, parseTeams } from '$lib/espn';
import type { SyncDetail, SyncKind, UsDate } from '$lib/types';
import { db, schema } from './db';
import { oldestUnmatchedFinal, syncVideos } from './videos';

async function getJson(url: string): Promise<unknown> {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${res.status} from ${url}`);
	return res.json();
}

/** Runs `fn` over `items` with at most `limit` in flight, keeping input order in the result. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
	const out: R[] = new Array(items.length);
	let next = 0;
	const worker = async () => {
		while (next < items.length) {
			const i = next++;
			out[i] = await fn(items[i]);
		}
	};
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return out;
}

/** Records a `sync_run` around `work`, which fills in `detail`. A thrown error marks the run failed. */
export async function recordRun(
	kind: SyncKind,
	work: (detail: SyncDetail) => Promise<void>
): Promise<{ ok: boolean; detail: SyncDetail }> {
	const [run] = await db.insert(schema.syncRun).values({ kind }).returning({ id: schema.syncRun.id });
	const detail: SyncDetail = {};
	let ok = true;
	try {
		await work(detail);
	} catch (error) {
		ok = false;
		(detail.errors ??= []).push(error instanceof Error ? error.message : String(error));
	}
	await db
		.update(schema.syncRun)
		.set({ finishedAt: new Date(), ok, detail })
		.where(eq(schema.syncRun.id, run.id));
	return { ok, detail };
}

/** Upserts the 30 teams from ESPN. Idempotent. */
export async function syncTeams(): Promise<number> {
	const teams = parseTeams(await getJson(`${ESPN}/teams?limit=50`));
	await db
		.insert(schema.team)
		.values(teams)
		.onConflictDoUpdate({
			target: schema.team.id,
			set: {
				abbr: sql`excluded.abbr`,
				name: sql`excluded.name`,
				location: sql`excluded.location`,
				fullName: sql`excluded.full_name`,
				conference: sql`excluded.conference`,
				division: sql`excluded.division`,
				color: sql`excluded.color`,
				altColor: sql`excluded.alt_color`,
				logoUrl: sql`excluded.logo_url`
			}
		});
	return teams.length;
}

/** Upserts one US date's games from ESPN's scoreboard. Idempotent. Returns the game count. */
export async function syncDay(date: UsDate): Promise<number> {
	const games = parseScoreboard(await getJson(`${ESPN}/scoreboard?dates=${compact(date)}`), date);
	if (games.length === 0) return 0;
	await db
		.insert(schema.game)
		.values(games)
		.onConflictDoUpdate({
			target: schema.game.id,
			set: {
				date: sql`excluded.date`,
				tipUtc: sql`excluded.tip_utc`,
				homeId: sql`excluded.home_id`,
				awayId: sql`excluded.away_id`,
				status: sql`excluded.status`,
				homeScore: sql`excluded.home_score`,
				awayScore: sql`excluded.away_score`,
				homeRecord: sql`excluded.home_record`,
				awayRecord: sql`excluded.away_record`,
				headline: sql`excluded.headline`,
				label: sql`excluded.label`,
				season: sql`excluded.season`,
				seasonType: sql`excluded.season_type`,
				updatedAt: sql`now()`
			}
		});
	return games.length;
}

/** Syncs every date in the range, six at a time, into `detail`. */
export async function syncDays(dates: UsDate[], detail: SyncDetail): Promise<void> {
	const counts = await mapLimit(dates, 6, async (date) => {
		try {
			return await syncDay(date);
		} catch (error) {
			(detail.errors ??= []).push(`${date}: ${error instanceof Error ? error.message : error}`);
			return 0;
		}
	});
	detail.days = dates;
	detail.games = (detail.games ?? 0) + counts.reduce((a, b) => a + b, 0);
}

/**
 * Loads teams, every game from `from` to `to`, and the playlist back to `from` (at most 80 pages),
 * then durations and up to 10 searches for the season's unmatched finals.
 */
export function backfill(from: UsDate, to: UsDate) {
	return recordRun('backfill', async (detail) => {
		await syncTeams();
		await syncDays(dateRange(from, to), detail);
		await syncVideos(
			{ stopBefore: new Date(`${from}T00:00:00Z`), pageCap: 80, searchNewerThan: null },
			detail
		);
		if (detail.errors?.length) throw new Error(`${detail.errors.length} days failed`);
	});
}

const DAY = 24 * 60 * 60 * 1000;

/**
 * The half-hourly sync: ESPN for yesterday and today, then the playlist back past the oldest
 * final from the last 3 days that still lacks a full-game video (at most 10 pages), durations,
 * and the search fallback for finals from the last 7 days. Each half records its own run.
 */
export async function runSync(now = new Date()) {
	const today = usDate(now);
	const scores = await recordRun('scores', async (detail) => {
		await syncDays([addDays(today, -1), today], detail);
		if (detail.errors?.length) throw new Error(`${detail.errors.length} days failed`);
	});
	const videos = await recordRun('videos', async (detail) => {
		const stopBefore = await oldestUnmatchedFinal(today);
		await syncVideos({ stopBefore, pageCap: 10, searchNewerThan: new Date(now.getTime() - 7 * DAY) }, detail);
	});
	return { ok: scores.ok && videos.ok, scores: scores.detail, videos: videos.detail };
}

/** The daily schedule pull: today and the next 7 days, so future dates show tip times. */
export function runSchedule(now = new Date()) {
	const today = usDate(now);
	return recordRun('schedule', async (detail) => {
		await syncDays(dateRange(today, addDays(today, 7)), detail);
		if (detail.errors?.length) throw new Error(`${detail.errors.length} days failed`);
	});
}
