import { error, json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { isUsDate, usDate } from '$lib/dates';
import { backfill } from '$lib/server/sync';
import { hasBearer } from '$lib/server/token';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 300 };

/** Loads teams and every game from `from` (default 2026-10-01) to `to` (default today). Idempotent. */
export const GET: RequestHandler = async ({ request, url }) => {
	if (!hasBearer(request, env.CRON_SECRET)) return json({ message: 'Unauthorized.' }, { status: 401 });
	const from = url.searchParams.get('from') ?? '2026-10-01';
	const to = url.searchParams.get('to') ?? usDate(new Date());
	if (!isUsDate(from) || !isUsDate(to) || from > to) error(400, 'from and to must be YYYY-MM-DD, from <= to');
	return json(await backfill(from, to));
};
