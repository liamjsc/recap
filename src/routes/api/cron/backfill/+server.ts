import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { syncTeams } from '$lib/server/sync';
import { hasBearer } from '$lib/server/token';
import type { RequestHandler } from './$types';

export const config = { maxDuration: 300 };

export const GET: RequestHandler = async ({ request }) => {
	if (!hasBearer(request, env.CRON_SECRET)) return json({ message: 'Unauthorized.' }, { status: 401 });
	return json({ teams: await syncTeams() });
};
