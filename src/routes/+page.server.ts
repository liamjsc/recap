import { usDate } from '$lib/dates';
import { staleLine } from '$lib/night';
import { lastSyncAt, latestNight, loadNight } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const now = new Date();
	const today = usDate(now);
	const [date, lastSync] = await Promise.all([latestNight(), lastSyncAt()]);
	return { ...(await loadNight(date ?? today)), today, now, stale: staleLine(lastSync, now) };
};
