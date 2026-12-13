import { describe, expect, it } from 'vitest';
import { addDays, dateRange, isUsDate, parseLongDate, usDate } from './dates';

describe('usDate', () => {
	it('puts a 10 pm Eastern tip on that evening, not the next UTC day', () => {
		expect(usDate(new Date('2026-12-13T03:00:00Z'))).toBe('2026-12-12');
		expect(usDate(new Date('2026-12-13T05:30:00Z'))).toBe('2026-12-13');
	});
});

describe('date arithmetic', () => {
	it('crosses month and year ends', () => {
		expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
		expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
		expect(dateRange('2026-10-30', '2026-11-02')).toEqual([
			'2026-10-30',
			'2026-10-31',
			'2026-11-01',
			'2026-11-02'
		]);
	});

	it('validates route dates', () => {
		expect(isUsDate('2026-12-12')).toBe(true);
		expect(isUsDate('2026-13-40')).toBe(false);
		expect(isUsDate('yesterday')).toBe(false);
	});
});

describe('parseLongDate', () => {
	it('reads the date at the end of a highlight title', () => {
		expect(parseLongDate('FULL GAME HIGHLIGHTS | December 2, 2026')).toBe('2026-12-02');
		expect(parseLongDate('no date here')).toBeNull();
	});
});
