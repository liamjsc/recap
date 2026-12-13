import { allTeams } from '$lib/server/queries';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => ({ teams: await allTeams() });
