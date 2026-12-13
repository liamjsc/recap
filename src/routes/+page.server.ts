import { usDate } from '$lib/dates';
import { latestNight, loadNight } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const today = usDate(new Date());
	const date = (await latestNight()) ?? today;
	return { ...(await loadNight(date)), today, now: new Date() };
};
