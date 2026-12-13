import { DIVISIONS } from './divisions';
import type { Team } from './types';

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
