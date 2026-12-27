import { describe, expect, it } from 'vitest';
import {
	buildQueue,
	formatDuration,
	formatTip,
	formatTotal,
	missingHighlight,
	nightLabel,
	orderGames,
	pickCut,
	resultFor,
	scoreLabel,
	staleLine,
	type CardGame,
	type TeamLite
} from './night';

const team = (abbr: string, id = abbr): TeamLite => ({
	id,
	abbr,
	name: abbr,
	location: abbr,
	color: '000000',
	altColor: 'ffffff',
	logoUrl: ''
});

function game(id: string, over: Partial<CardGame>): CardGame {
	return {
		id,
		date: '2026-12-12',
		tipUtc: new Date('2026-12-13T00:00:00Z'),
		status: 'final',
		homeScore: 100,
		awayScore: 90,
		homeRecord: null,
		awayRecord: null,
		headline: null,
		label: null,
		seasonType: 2,
		home: team(`H${id}`),
		away: team(`A${id}`),
		full: null,
		extended: null,
		...over
	};
}

describe('orderGames', () => {
	const blowout = game('blowout', { homeScore: 140, awayScore: 100 });
	const close = game('close', { homeScore: 101, awayScore: 100 });
	const middle = game('middle', { homeScore: 110, awayScore: 100 });
	const live = game('live', { status: 'live', homeScore: 50, awayScore: 50 });
	const late = game('late', { status: 'scheduled', tipUtc: new Date('2026-12-13T03:00:00Z') });
	const early = game('early', { status: 'scheduled', tipUtc: new Date('2026-12-13T01:00:00Z') });
	const all = [late, blowout, live, early, middle, close];

	it('puts finals closest first, then live, then scheduled by tip', () => {
		expect(orderGames(all, []).map((g) => g.id)).toEqual(['close', 'middle', 'blowout', 'live', 'early', 'late']);
	});

	it("puts a followed team's game first, home or away", () => {
		expect(orderGames(all, ['Ablowout']).map((g) => g.id)[0]).toBe('blowout');
		expect(orderGames(all, ['Hlate', 'Ablowout']).map((g) => g.id).slice(0, 2)).toEqual(['blowout', 'late']);
	});
});

describe('pickCut', () => {
	const full = { youtubeId: 'f', thumbnailUrl: '', durationS: 600 };
	const extended = { youtubeId: 'e', thumbnailUrl: '', durationS: 1200 };

	it('plays the chosen cut and falls back to the other', () => {
		expect(pickCut({ full, extended }, 'extended')).toBe(extended);
		expect(pickCut({ full, extended: null }, 'extended')).toBe(full);
		expect(pickCut({ full: null, extended }, 'full')).toBe(extended);
		expect(pickCut({ full: null, extended: null }, 'full')).toBeNull();
	});
});

describe('labels and formats', () => {
	it('names the night relative to today', () => {
		expect(nightLabel('2026-12-12', '2026-12-13')).toBe('Last night');
		expect(nightLabel('2026-12-13', '2026-12-13')).toBe('Tonight');
		expect(nightLabel('2026-12-10', '2026-12-13')).toBe('3 nights ago');
		expect(nightLabel('2026-12-16', '2026-12-13')).toBe('In 3 days');
		expect(nightLabel('2027-01-01', '2026-12-31')).toBe('Tomorrow');
	});

	it('formats tips in Eastern time and durations as a clock', () => {
		expect(formatTip(new Date('2026-12-13T00:30:00Z'))).toBe('7:30 PM ET');
		expect(formatDuration(598)).toBe('9:58');
		expect(formatDuration(3723)).toBe('1:02:03');
		expect(formatTotal(7860)).toBe('2 h 11 min');
		expect(formatTotal(1500)).toBe('25 min');
	});

	it('says how long a final has waited for its highlight', () => {
		const tip = new Date('2026-12-13T00:00:00Z');
		expect(missingHighlight(tip, new Date('2026-12-13T03:00:00Z'))).toBe('No highlight yet · final under 1 h ago');
		expect(missingHighlight(tip, new Date('2026-12-13T05:00:00Z'))).toBe('No highlight yet · final 2 h ago');
		expect(missingHighlight(tip, new Date('2026-12-15T05:00:00Z'))).toBe('No highlight posted');
	});
});

describe('scoreLabel', () => {
	const g = (over: Partial<CardGame>) =>
		game('1', { away: { ...team('LAC'), name: 'Clippers' }, home: { ...team('SA'), name: 'Spurs' }, ...over });

	it('names the status and offers the score only while one is hidden', () => {
		expect(scoreLabel(g({ status: 'final' }), false)).toBe('Clippers at Spurs. Final. Show score');
		expect(scoreLabel(g({ status: 'final' }), true)).toBe('Clippers at Spurs. Final');
		expect(scoreLabel(g({ status: 'live' }), false)).toBe('Clippers at Spurs. Live. Show score');
		expect(scoreLabel(g({ status: 'live' }), true)).toBe('Clippers at Spurs. Live');
		expect(scoreLabel(g({ status: 'scheduled', tipUtc: new Date('2026-12-13T00:30:00Z') }), false)).toBe(
			'Clippers at Spurs. Tips 7:30 PM ET'
		);
		expect(scoreLabel(g({ status: 'other' }), false)).toBe('Clippers at Spurs. TBD');
	});
});

describe('resultFor', () => {
	it('reads a win or loss from either side', () => {
		const g = game('x', { homeScore: 99, awayScore: 104 });
		expect(resultFor(g, g.away.id)).toBe('W');
		expect(resultFor(g, g.home.id)).toBe('L');
		expect(resultFor({ ...g, status: 'scheduled' }, g.home.id)).toBeNull();
	});
});

describe('buildQueue', () => {
	const clip = (id: string) => ({ youtubeId: id, thumbnailUrl: '', durationS: 600 });
	const close = game('close', { homeScore: 101, awayScore: 100, full: clip('c'), extended: clip('cx') });
	const blowout = game('blowout', { homeScore: 140, awayScore: 100, full: clip('b') });
	const none = game('none', { homeScore: 100, awayScore: 99 });
	const top10 = clip('t');

	it('plays games in night order, skips games without a highlight, and ends with the Top 10', () => {
		expect(buildQueue([blowout, none, close], top10, [], 'full').map((q) => q.video.youtubeId)).toEqual(['c', 'b', 't']);
	});

	it('follows the chosen cut and puts followed teams first', () => {
		const queue = buildQueue([blowout, close], null, ['Hblowout'], 'extended');
		expect(queue.map((q) => q.video.youtubeId)).toEqual(['b', 'cx']);
	});
});

describe('staleLine', () => {
	const at = (iso: string) => new Date(iso);

	it('speaks up only once the newest sync is over 3 hours old', () => {
		const now = at('2026-12-13T10:00:00Z');
		expect(staleLine(at('2026-12-13T08:30:00Z'), now)).toBeNull();
		expect(staleLine(at('2026-12-13T07:00:01Z'), now)).toBeNull();
		expect(staleLine(at('2026-12-13T06:59:59Z'), now)).toBe('Last updated 3 h ago');
	});

	it('speaks up only from 04:00 through 16:59 UTC', () => {
		const lastSync = at('2026-12-12T20:00:00Z');
		expect(staleLine(lastSync, at('2026-12-13T03:59:59Z'))).toBeNull();
		expect(staleLine(lastSync, at('2026-12-13T04:00:00Z'))).toBe('Last updated 8 h ago');
		expect(staleLine(lastSync, at('2026-12-13T16:59:59Z'))).toBe('Last updated 20 h ago');
		expect(staleLine(lastSync, at('2026-12-13T17:00:00Z'))).toBeNull();
	});
});
