import { readPrefs } from '$lib/prefs.svelte';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies, locals }) => ({
	prefs: readPrefs((name) => cookies.get(name)),
	ui: locals.ui
});
