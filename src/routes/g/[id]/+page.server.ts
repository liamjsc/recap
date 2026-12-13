import { error } from '@sveltejs/kit';
import { loadGame } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const game = await loadGame(params.id);
	if (!game) error(404, 'No game with that id.');
	return { game, now: new Date() };
};
