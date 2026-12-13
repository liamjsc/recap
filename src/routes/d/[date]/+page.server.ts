import { error } from '@sveltejs/kit';
import { isUsDate, usDate } from '$lib/dates';
import { staleLine } from '$lib/night';
import { lastSyncAt, loadNight } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!isUsDate(params.date)) error(404, 'Dates look like 2026-12-12.');
	const now = new Date();
	const [night, lastSync] = await Promise.all([loadNight(params.date), lastSyncAt()]);
	return { ...night, today: usDate(now), now, stale: staleLine(lastSync, now) };
};
