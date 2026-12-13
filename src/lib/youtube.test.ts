import { describe, expect, it } from 'vitest';
import page from './fixtures/youtube-playlist-page.json';
import titles from './fixtures/youtube-titles.json';
import { parseDuration, parseDurations, parsePlaylistPage, parseTitle } from './youtube';

describe('parseTitle', () => {
	it.each([
		[
			'HAWKS at TRAIL BLAZERS | FULL GAME HIGHLIGHTS | December 12, 2026',
			{ kind: 'full', away: 'HAWKS', home: 'TRAIL BLAZERS', date: '2026-12-12' }
		],
		[
			'EXTENDED: KNICKS at HEAT | FULL GAME HIGHLIGHTS | December 12, 2026',
			{ kind: 'extended', away: 'KNICKS', home: 'HEAT', date: '2026-12-12' }
		],
		[
			'MAGIC at 76ERS | FULL GAME HIGHLIGHTS | December 12, 2026',
			{ kind: 'full', away: 'MAGIC', home: '76ERS', date: '2026-12-12' }
		],
		[
			"NBA's Top 10 Plays of the Night | December 12, 2026",
			{ kind: 'top10', date: '2026-12-12' }
		],
		[
			'ROCKETS AT NUGGETS | EMIRATES NBA CUP 🏆 | FULL GAME HIGHLIGHTS | November 20, 2026',
			{ kind: 'full', away: 'ROCKETS', home: 'NUGGETS', date: '2026-11-20' }
		],
		[
			'SPURS vs CELTICS | EMIRATES NBA CUP CHAMPIONSHIP 🏆 | FULL GAME HIGHLIGHTS | December 11, 2026',
			{ kind: 'full', away: 'SPURS', home: 'CELTICS', date: '2026-12-11' }
		],
		[
			'EXTENDED: SPURS vs CELTICS | EMIRATES NBA CUP CHAMPIONSHIP 🏆 | FULL GAME HIGHLIGHTS |',
			{ kind: 'extended', away: 'SPURS', home: 'CELTICS', date: null }
		],
		[
			'NUGGETS at LAKERS | NBA PRESEASON FULL GAME HIGHLIGHTS | October 16, 2026',
			{ kind: 'full', away: 'NUGGETS', home: 'LAKERS', date: '2026-10-16' }
		]
	])('%s', (title, expected) => {
		expect(parseTitle(title)).toEqual(expected);
	});

	it.each([
		'Final 4:07 WILD ENDING Hornets at Wizards | December 12, 2026',
		'The Spurs vs Knicks 2025 Emirates NBA Cup Championship 🏆 | Full Game',
		'Top 10 NBA “Jams” of the Season So Far… But They Get Progressively Better! 💥',
		"NBA's Nightly Recap | December 12, 2026",
		'Jamal Murray CATCHES FIRE for 31 PTS & 5 THREES  | December 12, 2026'
	])('ignores %s', (title) => {
		expect(parseTitle(title)).toBeNull();
	});

	it('reads every full-game title the channel posted this season', () => {
		const full = titles.filter((t) => /FULL GAME HIGHLIGHTS/.test(t));
		expect(full.length).toBeGreaterThan(450);
		expect(full.filter((t) => parseTitle(t) === null)).toEqual([]);
		const nightly = titles.filter((t) => /^NBA's Top 10 Plays of the Night/.test(t));
		expect(nightly.every((t) => parseTitle(t)?.kind === 'top10')).toBe(true);
	});
});

describe('parsePlaylistPage', () => {
	it('reads ids, titles, publish times, the largest thumbnail, and the next page', () => {
		const { uploads, next } = parsePlaylistPage(page);
		expect(uploads).toHaveLength(50);
		expect(next).toBeTruthy();
		const blazers = uploads.find((u) => u.youtubeId === 'YDaCXB3vdIU');
		expect(blazers).toEqual({
			youtubeId: 'YDaCXB3vdIU',
			title: 'HAWKS at TRAIL BLAZERS | FULL GAME HIGHLIGHTS | December 12, 2026',
			publishedAt: new Date('2026-12-13T05:43:24Z'),
			thumbnailUrl: 'https://i.ytimg.com/vi/YDaCXB3vdIU/maxresdefault.jpg'
		});
	});
});

describe('durations', () => {
	it('parses ISO 8601 durations', () => {
		expect(parseDuration('PT9M58S')).toBe(598);
		expect(parseDuration('PT1H2M3S')).toBe(3723);
		expect(parseDuration('PT45S')).toBe(45);
		expect(parseDuration('P0D')).toBe(0);
		expect(parseDuration('nonsense')).toBeNull();
	});

	it('maps a videos response by id', () => {
		const json = { items: [{ id: 'a', contentDetails: { duration: 'PT10M' } }] };
		expect(parseDurations(json)).toEqual(new Map([['a', 600]]));
	});
});
