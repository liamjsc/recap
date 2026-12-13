import { describe, expect, it } from 'vitest';
import cupFinal from './fixtures/espn-scoreboard-20261211.json';
import finished from './fixtures/espn-scoreboard-20261212.json';
import future from './fixtures/espn-scoreboard-20261220.json';
import preseason from './fixtures/espn-scoreboard-20261010.json';
import teamsJson from './fixtures/espn-teams.json';
import { parseScoreboard, parseTeams, toStatus } from './espn';

describe('parseTeams', () => {
	const teams = parseTeams(teamsJson);

	it('returns all 30 teams, 15 per conference, 5 per division', () => {
		expect(teams).toHaveLength(30);
		expect(teams.filter((t) => t.conference === 'East')).toHaveLength(15);
		const divisions = Map.groupBy(teams, (t) => t.division);
		expect([...divisions.values()].map((d) => d.length)).toEqual([5, 5, 5, 5, 5, 5]);
	});

	it('keeps the names the playlist titles use', () => {
		const memphis = teams.find((t) => t.abbr === 'MEM');
		expect(memphis).toMatchObject({
			id: '29',
			name: 'Grizzlies',
			location: 'Memphis',
			fullName: 'Memphis Grizzlies',
			conference: 'West',
			division: 'Southwest',
			color: '5d76a9',
			logoUrl: 'https://a.espncdn.com/i/teamlogos/nba/500/mem.png'
		});
		expect(teams.find((t) => t.abbr === 'PHI')?.name).toBe('76ers');
		expect(teams.find((t) => t.abbr === 'POR')?.name).toBe('Trail Blazers');
	});
});

describe('parseScoreboard', () => {
	it('reads a finished night: scores, post-game records, and the recap headline', () => {
		const games = parseScoreboard(finished, '2026-12-12');
		expect(games).toHaveLength(8);
		expect(games.every((g) => g.status === 'final' && g.date === '2026-12-12')).toBe(true);
		expect(games[0]).toMatchObject({
			id: '401910090',
			homeId: '29',
			awayId: '15',
			homeScore: 136,
			awayScore: 103,
			homeRecord: '17-9',
			awayRecord: '5-21',
			label: null,
			season: 2027,
			seasonType: 2
		});
		expect(games[0].tipUtc.toISOString()).toBe('2026-12-12T22:00:00.000Z');
		expect(games[0].headline).toMatch(/^Cam Spencer and Cedric Coward scored 25 points apiece/);
	});

	it('reads a future night as scheduled with no scores and no headline', () => {
		const games = parseScoreboard(future, '2026-12-20');
		expect(games).toHaveLength(10);
		for (const g of games) {
			expect(g).toMatchObject({ status: 'scheduled', homeScore: null, awayScore: null, headline: null });
		}
	});

	it('keeps the event label, such as the NBA Cup final', () => {
		const [final] = parseScoreboard(cupFinal, '2026-12-11');
		expect(final).toMatchObject({ label: 'NBA Cup Championship', homeScore: 94, awayScore: 84 });
	});

	it('marks preseason games with season type 1', () => {
		const games = parseScoreboard(preseason, '2026-10-10');
		expect(games.every((g) => g.seasonType === 1)).toBe(true);
		expect(games.map((g) => g.label)).toContain('NBA Canada Games 2026');
	});

	it('skips events without two of the 30 teams, such as the All-Star Game', () => {
		const allStar = structuredClone(cupFinal);
		allStar.events[0].competitions[0].competitors[0].team.abbreviation = 'LEB';
		expect(parseScoreboard(allStar, '2026-12-11')).toEqual([]);
	});
});

describe('toStatus', () => {
	it.each([
		[{ name: 'STATUS_SCHEDULED', state: 'pre', completed: false }, 'scheduled'],
		[{ name: 'STATUS_IN_PROGRESS', state: 'in', completed: false }, 'live'],
		[{ name: 'STATUS_HALFTIME', state: 'in', completed: false }, 'live'],
		[{ name: 'STATUS_FINAL', state: 'post', completed: true }, 'final'],
		[{ name: 'STATUS_POSTPONED', state: 'post', completed: false }, 'other'],
		[{ name: 'STATUS_DELAYED', state: 'pre', completed: false }, 'other']
	])('%o is %s', (type, status) => {
		expect(toStatus(type)).toBe(status);
	});
});
