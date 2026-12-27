import { addDays } from './dates';
import type { GameStatus, UsDate } from './types';

export interface TeamLite {
	id: string;
	abbr: string;
	name: string;
	location: string;
	color: string;
	altColor: string;
	logoUrl: string;
}

export interface VideoLite {
	youtubeId: string;
	thumbnailUrl: string;
	durationS: number | null;
}

/** One game as every page renders it: the row, both teams, and its two cuts. */
export interface CardGame {
	id: string;
	date: UsDate;
	tipUtc: Date;
	status: GameStatus;
	homeScore: number | null;
	awayScore: number | null;
	homeRecord: string | null;
	awayRecord: string | null;
	headline: string | null;
	label: string | null;
	seasonType: number;
	home: TeamLite;
	away: TeamLite;
	full: VideoLite | null;
	extended: VideoLite | null;
}

export type Cut = 'full' | 'extended';

export interface DayCount {
	date: UsDate;
	count: number;
}

const STATUS_RANK: Record<GameStatus, number> = { final: 0, live: 1, scheduled: 2, other: 3 };

export function margin(g: Pick<CardGame, 'homeScore' | 'awayScore'>): number {
	return g.homeScore === null || g.awayScore === null ? Infinity : Math.abs(g.homeScore - g.awayScore);
}

export function isFollowed(g: Pick<CardGame, 'home' | 'away'>, followed: readonly string[]): boolean {
	return followed.includes(g.home.abbr) || followed.includes(g.away.abbr);
}

/** Followed teams' games first, then finals closest first, then live, then scheduled by tip time. */
export function orderGames<G extends CardGame>(games: G[], followed: readonly string[]): G[] {
	return [...games].sort(
		(a, b) =>
			Number(isFollowed(b, followed)) - Number(isFollowed(a, followed)) ||
			STATUS_RANK[a.status] - STATUS_RANK[b.status] ||
			(a.status === 'final' ? margin(a) - margin(b) : 0) ||
			a.tipUtc.getTime() - b.tipUtc.getTime() ||
			a.id.localeCompare(b.id)
	);
}

/** The video to play for a cut, falling back to whichever cut exists. */
export function pickCut(g: Pick<CardGame, 'full' | 'extended'>, cut: Cut): VideoLite | null {
	return (cut === 'extended' ? (g.extended ?? g.full) : (g.full ?? g.extended)) ?? null;
}

export function nightLabel(date: UsDate, today: UsDate): string {
	const days = Math.round((Date.parse(date) - Date.parse(today)) / (24 * HOUR));
	if (days === 0) return 'Tonight';
	if (days === -1) return 'Last night';
	if (days === 1) return 'Tomorrow';
	return days > 0 ? `In ${days} days` : `${-days} nights ago`;
}

export function formatDate(date: UsDate, style: 'long' | 'short' = 'long'): string {
	return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
		weekday: style === 'long' ? 'long' : 'short',
		month: style === 'long' ? 'long' : 'short',
		day: 'numeric',
		timeZone: 'UTC'
	});
}

export function formatTip(tip: Date): string {
	const time = tip.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: 'America/New_York'
	});
	return `${time} ET`;
}

/** The score panel's accessible name, which replaces its visible status text. */
export function scoreLabel(g: Pick<CardGame, 'status' | 'tipUtc' | 'home' | 'away'>, shown: boolean): string {
	const matchup = `${g.away.name} at ${g.home.name}`;
	if (g.status === 'scheduled') return `${matchup}. Tips ${formatTip(g.tipUtc)}`;
	if (g.status === 'other') return `${matchup}. TBD`;
	const status = `${matchup}. ${g.status === 'final' ? 'Final' : 'Live'}`;
	return shown ? status : `${status}. Show score`;
}

/** `598` to `9:58`, `3723` to `1:02:03`. */
export function formatDuration(seconds: number | null): string {
	if (seconds === null) return '';
	const h = Math.floor(seconds / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	const s = String(seconds % 60).padStart(2, '0');
	return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** `7860` to `2 h 11 min`. */
export function formatTotal(seconds: number): string {
	const minutes = Math.round(seconds / 60);
	const h = Math.floor(minutes / 60);
	return h ? `${h} h ${minutes % 60} min` : `${minutes} min`;
}

const HOUR = 60 * 60 * 1000;
/** A game runs about two and a half hours, so a final's end time is estimated from its tip. */
const GAME_LENGTH = 2.5 * HOUR;

/** What a final with no highlight shows: `No highlight yet · final 2 h ago`, then `No highlight posted` after 36 hours. */
export function missingHighlight(tip: Date, now: Date): string {
	const since = now.getTime() - tip.getTime() - GAME_LENGTH;
	if (since > 36 * HOUR) return 'No highlight posted';
	if (since < HOUR) return 'No highlight yet · final under 1 h ago';
	return `No highlight yet · final ${Math.floor(since / HOUR)} h ago`;
}

export type Result = 'W' | 'L';

/** Win or loss for `teamId` in a final, from the scores. */
export function resultFor(
	g: Pick<CardGame, 'status' | 'homeScore' | 'awayScore' | 'home'>,
	teamId: string
): Result | null {
	if (g.status !== 'final' || g.homeScore === null || g.awayScore === null) return null;
	const homeWon = g.homeScore > g.awayScore;
	return (g.home.id === teamId) === homeWon ? 'W' : 'L';
}

/** A team logo from ESPN's resizer, dark-background variant by default. */
export function logoSrc(team: Pick<TeamLite, 'logoUrl'>, px: number, dark = true): string {
	const path = new URL(team.logoUrl).pathname.replace('/nba/500/', dark ? '/nba/500-dark/' : '/nba/500/');
	return `https://a.espncdn.com/combiner/i?img=${path}&w=${px}&h=${px}`;
}

/** 16:9 thumbnails only: YouTube's `mqdefault` (320 wide) and `maxresdefault` (1280 wide). */
export function thumbSrcset(v: Pick<VideoLite, 'youtubeId'>): string {
	return `https://i.ytimg.com/vi/${v.youtubeId}/mqdefault.jpg 320w, https://i.ytimg.com/vi/${v.youtubeId}/maxresdefault.jpg 1280w`;
}

export type QueueItem =
	| { key: string; kind: 'game'; game: CardGame; video: VideoLite }
	| { key: 'top10'; kind: 'top10'; video: VideoLite };

/** Play the night: every game with a highlight in night order, then the Top 10. */
export function buildQueue(
	games: CardGame[],
	top10: VideoLite | null,
	followed: readonly string[],
	cut: Cut
): QueueItem[] {
	const items: QueueItem[] = orderGames(games, followed).flatMap((game) => {
		const video = pickCut(game, cut);
		return video ? [{ key: game.id, kind: 'game' as const, game, video }] : [];
	});
	return top10 ? [...items, { key: 'top10', kind: 'top10', video: top10 }] : items;
}

/**
 * The quiet line the night page shows when data is stale: only from 04:00 to 16:59 UTC and only
 * once the newest sync is over 3 hours old. Vercel crons call the sync once an hour from the 02:00
 * hour, each at some minute within its hour, so by 04:00 at least one has had its chance, and one
 * missed run stays quiet.
 */
export function staleLine(lastSync: Date | null, now: Date): string | null {
	const hour = now.getUTCHours();
	if (!lastSync || hour < 4 || hour > 16) return null;
	const age = now.getTime() - lastSync.getTime();
	return age > 3 * HOUR ? `Last updated ${Math.floor(age / HOUR)} h ago` : null;
}
