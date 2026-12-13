import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { runSync } from '$lib/server/sync';
import { hasBearer } from '$lib/server/token';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 300 };

/** The schedule runner on Liam's PC calls this every 30 minutes from 02:00 to 16:30 UTC and at 20:00. */
export const GET: RequestHandler = async ({ request }) => {
	if (!hasBearer(request, env.JOB_TOKEN)) return json({ message: 'Unauthorized.' }, { status: 401 });
	const result = await runSync();
	return json(result, { status: result.ok ? 200 : 500 });
};
