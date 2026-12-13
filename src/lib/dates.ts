import type { UsDate } from './types';

const eastern = new Intl.DateTimeFormat('en-CA', {
	timeZone: 'America/New_York',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
});

/** The US (Eastern) calendar date at `at`. ESPN groups a night's games under this date. */
export function usDate(at: Date): UsDate {
	return eastern.format(at);
}

export function isUsDate(value: string): value is UsDate {
	return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T12:00:00Z`));
}

export function addDays(date: UsDate, days: number): UsDate {
	const at = new Date(`${date}T12:00:00Z`);
	at.setUTCDate(at.getUTCDate() + days);
	return at.toISOString().slice(0, 10);
}

/** Every date from `from` to `to`, inclusive. */
export function dateRange(from: UsDate, to: UsDate): UsDate[] {
	const out: UsDate[] = [];
	for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
	return out;
}

/** `2026-12-12` to ESPN's `20261212`. */
export function compact(date: UsDate): string {
	return date.replaceAll('-', '');
}

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

/** `December 12, 2026` to `2026-12-12`, or null. */
export function parseLongDate(text: string): UsDate | null {
	const m = /([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/.exec(text);
	if (!m) return null;
	const month = MONTHS.findIndex((name) => name.toLowerCase() === m[1].toLowerCase());
	if (month === -1) return null;
	return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
}
