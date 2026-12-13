import { and, asc, desc, eq, gt, gte, inArray, lte, max, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { addDays } from '$lib/dates';
import type { CardGame, DayCount, VideoLite } from '$lib/night';
import type { UsDate } from '$lib/types';
import { db, schema } from './db';

const { game, team, video, syncRun } = schema;
const home = alias(team, 'home');
const away = alias(team, 'away');
const fullCut = alias(video, 'full_cut');
const extendedCut = alias(video, 'extended_cut');

const teamCols = (t: typeof home | typeof away) => ({
	id: t.id,
	abbr: t.abbr,
	name: t.name,
	location: t.location,
	color: t.color,
	altColor: t.altColor,
	logoUrl: t.logoUrl
});

const videoCols = (v: typeof fullCut | typeof extendedCut) => ({
	youtubeId: v.youtubeId,
	thumbnailUrl: v.thumbnailUrl,
	durationS: v.durationS
});

/** Games with both teams and both cuts in one query. */
async function cards(where: SQL | undefined, order: 'asc' | 'desc' = 'asc', limit = 500): Promise<CardGame[]> {
	const rows = await db
		.select({
			game,
			home: teamCols(home),
			away: teamCols(away),
			full: videoCols(fullCut),
			extended: videoCols(extendedCut)
		})
		.from(game)
		.innerJoin(home, eq(home.id, game.homeId))
		.innerJoin(away, eq(away.id, game.awayId))
		.leftJoin(fullCut, and(eq(fullCut.gameId, game.id), eq(fullCut.kind, 'full')))
		.leftJoin(extendedCut, and(eq(extendedCut.gameId, game.id), eq(extendedCut.kind, 'extended')))
		.where(where)
		.orderBy(order === 'asc' ? asc(game.tipUtc) : desc(game.tipUtc))
		.limit(limit);
	return rows.map((r) => ({
		id: r.game.id,
		date: r.game.date,
		tipUtc: r.game.tipUtc,
		status: r.game.status,
		homeScore: r.game.homeScore,
		awayScore: r.game.awayScore,
		homeRecord: r.game.homeRecord,
		awayRecord: r.game.awayRecord,
		headline: r.game.headline,
		label: r.game.label,
		seasonType: r.game.seasonType,
		home: r.home,
		away: r.away,
		full: lite(r.full),
		extended: lite(r.extended)
	}));
}

/** A left-joined cut comes back with null columns when the game has none. */
function lite(v: { youtubeId: string | null; thumbnailUrl: string | null; durationS: number | null } | null): VideoLite | null {
	return v?.youtubeId && v.thumbnailUrl ? { youtubeId: v.youtubeId, thumbnailUrl: v.thumbnailUrl, durationS: v.durationS } : null;
}

/** The most recent US date with at least one final, or null before any game is final. */
export async function latestNight(): Promise<UsDate | null> {
	const [row] = await db.select({ date: max(game.date) }).from(game).where(eq(game.status, 'final'));
	return row?.date ?? null;
}

export interface Night {
	date: UsDate;
	games: CardGame[];
	top10: VideoLite | null;
	strip: DayCount[];
	/** With no games on `date`: the nearest dates that have games. */
	nextDate: UsDate | null;
	prevDate: UsDate | null;
}

export async function loadNight(date: UsDate): Promise<Night> {
	const from = addDays(date, -3);
	const to = addDays(date, 3);
	const [games, top10, counts, around] = await Promise.all([
		cards(eq(game.date, date)),
		db
			.select({ youtubeId: video.youtubeId, thumbnailUrl: video.thumbnailUrl, durationS: video.durationS })
			.from(video)
			.where(and(eq(video.kind, 'top10'), eq(video.date, date)))
			.limit(1),
		db
			.select({ date: game.date, count: sql<number>`count(*)::int` })
			.from(game)
			.where(and(gte(game.date, from), lte(game.date, to)))
			.groupBy(game.date),
		db
			.execute<{ next: UsDate | null; prev: UsDate | null }>(
				sql`select (select min(date)::text from game where date > ${date}) as next,
					(select max(date)::text from game where date < ${date}) as prev`
			)
			.then((r) => r.rows[0])
	]);
	const byDate = new Map(counts.map((c) => [c.date, c.count]));
	const strip: DayCount[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) strip.push({ date: d, count: byDate.get(d) ?? 0 });
	return { date, games, top10: top10[0] ?? null, strip, nextDate: around.next, prevDate: around.prev };
}

export async function loadGame(id: string): Promise<CardGame | null> {
	const [g] = await cards(eq(game.id, id), 'asc', 1);
	return g ?? null;
}

export async function allTeams() {
	return db.select().from(team).orderBy(asc(team.conference), asc(team.division), asc(team.location));
}

export async function loadTeam(abbr: string) {
	const [row] = await db.select().from(team).where(eq(team.abbr, abbr.toUpperCase()));
	if (!row) return null;
	const [{ season }] = await db.select({ season: max(game.season) }).from(game);
	const games = await cards(
		and(or(eq(game.homeId, row.id), eq(game.awayId, row.id)), eq(game.season, season ?? 0), gt(game.seasonType, 1)),
		'desc'
	);
	return { team: row, games };
}

/** When the newest successful score, video, or backfill run finished. The schedule pull does not count. */
export async function lastSyncAt(): Promise<Date | null> {
	const [row] = await db
		.select({ at: max(syncRun.finishedAt) })
		.from(syncRun)
		.where(and(eq(syncRun.ok, true), inArray(syncRun.kind, ['scores', 'videos', 'backfill'])));
	return row?.at ?? null;
}
