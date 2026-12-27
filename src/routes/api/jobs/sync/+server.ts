import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runSync } from '$lib/server/sync';
import { hasBearer } from '$lib/server/token';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 300 };

/**
 * Vercel crons (`vercel.json`) call this once in each UTC hour from 02:00 through 16:00 and in the
 * 20:00 hour. They send `CRON_SECRET`, which must equal `JOB_TOKEN`.
 */
export const GET: RequestHandler = async ({ request }) => {
	if (!hasBearer(request, env.JOB_TOKEN)) return json({ message: 'Unauthorized.' }, { status: 401 });
	const result = await runSync();
	return json(result, { status: result.ok ? 200 : 500 });
};
