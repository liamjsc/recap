import { describe, expect, it } from 'vitest';
import teamsJson from './fixtures/espn-teams.json';
import { parseTeams } from './espn';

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
