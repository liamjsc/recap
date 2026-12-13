import { error } from '@sveltejs/kit';
import { isUsDate } from '$lib/dates';
import { loadNight } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!isUsDate(params.date)) error(404, 'Dates look like 2026-12-12.');
	const { date, games, top10 } = await loadNight(params.date);
	return { date, games, top10 };
};
