import { error } from '@sveltejs/kit';
import { loadTeam } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const found = await loadTeam(params.abbr);
	if (!found) error(404, `No team ${params.abbr.toUpperCase()}. Team pages use ESPN abbreviations, like /t/bos.`);
	return found;
};
