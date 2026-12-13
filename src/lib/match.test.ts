import { describe, expect, it } from 'vitest';
import { parseScoreboard, parseTeams } from './espn';
import cupFinal from './fixtures/espn-scoreboard-20261211.json';
import finished from './fixtures/espn-scoreboard-20261212.json';
import teamsJson from './fixtures/espn-teams.json';
import page from './fixtures/youtube-playlist-page.json';
import { matchVideos, teamFinder } from './match';
import { parsePlaylistPage } from './youtube';

const teams = parseTeams(teamsJson);
const games = [...parseScoreboard(finished, '2026-12-12'), ...parseScoreboard(cupFinal, '2026-12-11')];
const { uploads } = parsePlaylistPage(page);

describe('matchVideos', () => {
	const { videos, unmatched } = matchVideos(uploads, games, teams);
	const byKind = (kind: string) => videos.filter((v) => v.kind === kind);

	it('finds the full-game highlight for all 8 games on December 12', () => {
		const full = byKind('full').filter((v) => v.date === '2026-12-12');
		expect(full.map((v) => v.gameId).sort()).toEqual(
			games.filter((g) => g.date === '2026-12-12').map((g) => g.id).sort()
		);
		const blazers = full.find((v) => v.youtubeId === 'YDaCXB3vdIU');
		expect(blazers?.gameId).toBe('401910097');
	});

	it('matches an Extended cut to the same game', () => {
		const knicksHeat = games.find((g) => g.date === '2026-12-12' && g.homeId === '14');
		expect(byKind('extended').find((v) => v.youtubeId === '0onY8rj6ZmQ')?.gameId).toBe(knicksHeat?.id);
	});

	it('matches an undated neutral-site title by publish time, ignoring vs order', () => {
		expect(byKind('extended').find((v) => v.youtubeId === 'mB21vfZ5-1A')?.gameId).toBe('401909456');
	});

	it('keeps Top 10 videos by date with no game', () => {
		expect(byKind('top10').map((v) => [v.date, v.gameId])).toEqual([
			['2026-12-12', null],
			['2026-12-11', null]
		]);
	});

	it('drops uploads that are not highlights and reports none unmatched', () => {
		expect(videos).toHaveLength(8 + 2 + 2);
		expect(unmatched).toEqual([]);
	});

	it('reports a highlight whose game it does not know', () => {
		const lonely = matchVideos(uploads, [], teams);
		expect(lonely.unmatched.length).toBe(10);
		expect(lonely.videos.every((v) => v.kind === 'top10')).toBe(true);
	});
});

describe('teamFinder', () => {
	const find = teamFinder(teams);

	it('resolves nicknames with spaces and digits', () => {
		expect(find('TRAIL BLAZERS')).toBe('22');
		expect(find('76ERS')).toBe('20');
	});

	it('forgives a typo within two edits when one team is closest', () => {
		expect(find('PELCIANS')).toBe('3');
		expect(find('BULKS')).toBeNull();
		expect(find('SONICS')).toBeNull();
	});
});
