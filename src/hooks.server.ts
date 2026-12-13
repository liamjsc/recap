import type { Handle } from '@sveltejs/kit';
import { DEFAULT_UI, isUi, UI_COOKIE } from '$lib/ui';

export const handle: Handle = async ({ event, resolve }) => {
	const asked = event.url.searchParams.get('ui');
	if (isUi(asked)) {
		event.cookies.set(UI_COOKIE, asked, { path: '/', maxAge: 31536000, httpOnly: false, sameSite: 'lax' });
	}
	const stored = event.cookies.get(UI_COOKIE);
	event.locals.ui = isUi(asked) ? asked : isUi(stored) ? stored : DEFAULT_UI;
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%recap.ui%', event.locals.ui)
	});
};
