import { DIVISIONS } from './divisions';
import type { Game, GameStatus, Team, UsDate } from './types';

export const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba';

interface EspnTeam {
	id: string;
	abbreviation: string;
	displayName: string;
	name: string;
	location: string;
	color?: string;
	alternateColor?: string;
	logo?: string;
	logos?: { href: string }[];
}

function toTeam(t: EspnTeam): Team {
	const place = DIVISIONS[t.abbreviation];
	if (!place) throw new Error(`Unknown ESPN team ${t.abbreviation}`);
	return {
		id: t.id,
		abbr: t.abbreviation,
		name: t.name,
		location: t.location,
		fullName: t.displayName,
		conference: place.conference,
		division: place.division,
		color: t.color ?? '333333',
		altColor: t.alternateColor ?? 'cccccc',
		logoUrl: t.logos?.[0]?.href ?? t.logo ?? ''
	};
}

/** ESPN `/teams?limit=50` to the 30 team rows. */
export function parseTeams(json: unknown): Team[] {
	const leagues = (json as { sports?: { leagues?: { teams?: { team: EspnTeam }[] }[] }[] }).sports?.[0]
		?.leagues;
	const teams = leagues?.[0]?.teams?.map((entry) => toTeam(entry.team)) ?? [];
	if (teams.length !== 30) throw new Error(`Expected 30 ESPN teams, got ${teams.length}`);
	return teams;
}

interface EspnCompetitor {
	homeAway: 'home' | 'away';
	team: EspnTeam;
	score?: string;
	records?: { type?: string; summary: string }[];
}

interface EspnEvent {
	id: string;
	date: string;
	season: { year: number; type: number };
	competitions: {
		competitors: EspnCompetitor[];
		status: { type: { name: string; state: 'pre' | 'in' | 'post'; completed: boolean } };
		notes?: { headline?: string }[];
		headlines?: { description?: string }[];
	}[];
}

export function toStatus(type: { name: string; state: string; completed: boolean }): GameStatus {
	if (type.completed) return 'final';
	if (type.state === 'in') return 'live';
	if (type.state === 'pre' && type.name === 'STATUS_SCHEDULED') return 'scheduled';
	return 'other';
}

function score(c: EspnCompetitor, status: GameStatus): number | null {
	if (status !== 'final' && status !== 'live') return null;
	const n = Number(c.score);
	return Number.isFinite(n) ? n : null;
}

function record(c: EspnCompetitor): string | null {
	return (c.records?.find((r) => r.type === 'total') ?? c.records?.[0])?.summary ?? null;
}

function cleanHeadline(text: string | undefined): string | null {
	const trimmed = text?.replace(/^[\s—–-]+/, '').trim();
	return trimmed || null;
}

/**
 * ESPN `/scoreboard?dates=YYYYMMDD` to game rows. `date` is the date that was asked for. Events
 * without two of the 30 teams (the All-Star Game, Rising Stars) are skipped.
 */
export function parseScoreboard(json: unknown, date: UsDate): Game[] {
	const events = (json as { events?: EspnEvent[] }).events ?? [];
	return events.flatMap((e) => {
		const c = e.competitions[0];
		const home = c.competitors.find((x) => x.homeAway === 'home');
		const away = c.competitors.find((x) => x.homeAway === 'away');
		if (!home || !away || !DIVISIONS[home.team.abbreviation] || !DIVISIONS[away.team.abbreviation])
			return [];
		const status = toStatus(c.status.type);
		return [
			{
				id: e.id,
				date,
				tipUtc: new Date(e.date),
				homeId: home.team.id,
				awayId: away.team.id,
				status,
				homeScore: score(home, status),
				awayScore: score(away, status),
				homeRecord: record(home),
				awayRecord: record(away),
				headline: status === 'final' ? cleanHeadline(c.headlines?.[0]?.description) : null,
				label: c.notes?.[0]?.headline?.trim() || null,
				season: e.season.year,
				seasonType: e.season.type
			}
		];
	});
}
