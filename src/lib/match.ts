import { addDays } from './dates';
import type { Game, Team, Video } from './types';
import { parseTitle, type Upload } from './youtube';

export type MatchGame = Pick<Game, 'id' | 'date' | 'tipUtc' | 'homeId' | 'awayId'>;

function distance(a: string, b: string): number {
	const row = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		let diag = row[0];
		row[0] = i;
		for (let j = 1; j <= b.length; j++) {
			const above = row[j];
			row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
			diag = above;
		}
	}
	return row[b.length];
}

/**
 * Resolves a title nickname (`TRAIL BLAZERS`) to a team id. A typo within two edits (`PELCIANS`)
 * resolves when exactly one team is that close.
 */
export function teamFinder(teams: Team[]): (nickname: string) => string | null {
	const byName = new Map(teams.map((t) => [t.name.toUpperCase(), t.id]));
	return (nickname) => {
		const exact = byName.get(nickname);
		if (exact) return exact;
		const scored = [...byName].map(([name, id]) => ({ id, d: distance(name, nickname) }));
		const best = Math.min(...scored.map((s) => s.d));
		const closest = scored.filter((s) => s.d === best);
		return best <= 2 && closest.length === 1 ? closest[0].id : null;
	};
}

const DAY = 24 * 60 * 60 * 1000;

function findGame(
	games: MatchGame[],
	a: string,
	b: string,
	date: string | null,
	publishedAt: Date
): MatchGame | undefined {
	const pair = games.filter(
		(g) => (g.homeId === a && g.awayId === b) || (g.homeId === b && g.awayId === a)
	);
	if (date) {
		return (
			pair.find((g) => g.date === date) ??
			pair.find((g) => g.date === addDays(date, -1) || g.date === addDays(date, 1))
		);
	}
	return pair.find((g) => {
		const lag = publishedAt.getTime() - g.tipUtc.getTime();
		return lag > 0 && lag < 1.5 * DAY;
	});
}

/**
 * Pairs uploads with games by the teams and date in the title. Team order is ignored, since
 * neutral-site titles say `vs`. A title with no date matches the game that tipped within 36 hours
 * before the upload. Top 10 videos have no game. Uploads that are not highlights are dropped;
 * highlights with no game come back as `unmatched`. One video per game and cut, newest first.
 */
export function matchVideos(
	uploads: Upload[],
	games: MatchGame[],
	teams: Team[]
): { videos: Video[]; unmatched: Upload[] } {
	const team = teamFinder(teams);
	const videos = new Map<string, Video>();
	const unmatched: Upload[] = [];
	const newestFirst = [...uploads].sort((x, y) => y.publishedAt.getTime() - x.publishedAt.getTime());
	for (const upload of newestFirst) {
		const parsed = parseTitle(upload.title);
		if (!parsed) continue;
		const base = { ...upload, durationS: null };
		if (parsed.kind === 'top10') {
			const key = `top10:${parsed.date}`;
			if (!videos.has(key)) videos.set(key, { ...base, gameId: null, kind: 'top10', date: parsed.date });
			continue;
		}
		const a = team(parsed.away);
		const b = team(parsed.home);
		const game = a && b ? findGame(games, a, b, parsed.date, upload.publishedAt) : undefined;
		if (!game) {
			unmatched.push(upload);
			continue;
		}
		const key = `${game.id}:${parsed.kind}`;
		if (!videos.has(key)) videos.set(key, { ...base, gameId: game.id, kind: parsed.kind, date: game.date });
	}
	return { videos: [...videos.values()], unmatched };
}
