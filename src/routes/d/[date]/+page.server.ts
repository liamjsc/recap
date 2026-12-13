import { error } from '@sveltejs/kit';
import { isUsDate, usDate } from '$lib/dates';
import { loadNight } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!isUsDate(params.date)) error(404, 'Dates look like 2026-12-12.');
	return { ...(await loadNight(params.date)), today: usDate(new Date()), now: new Date() };
};
