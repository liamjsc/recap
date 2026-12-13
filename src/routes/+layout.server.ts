import { readPrefs } from '$lib/prefs.svelte';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => ({
	prefs: readPrefs((name) => cookies.get(name))
});
