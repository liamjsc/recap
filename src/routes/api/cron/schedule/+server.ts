import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runSchedule } from '$lib/server/sync';
import { hasBearer } from '$lib/server/token';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 60 };

/** Vercel cron calls this daily to load the next 7 days of games. */
export const GET: RequestHandler = async ({ request }) => {
	if (!hasBearer(request, env.CRON_SECRET)) return json({ message: 'Unauthorized.' }, { status: 401 });
	const result = await runSchedule();
	return json(result, { status: result.ok ? 200 : 500 });
};
