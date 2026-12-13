import { getContext, setContext } from 'svelte';
import type { Cut } from './night';

export type ScoresMode = 'hidden' | 'shown';

export interface StoredPrefs {
	followed: string[];
	scores: ScoresMode;
	cut: Cut;
}

/** Preferences live in cookies so the server renders the right order and shield on first paint. */
export const COOKIES = { followed: 'recap_follow', scores: 'recap_scores', cut: 'recap_cut' } as const;
const REVEALED = 'recap_revealed';

export function readPrefs(get: (name: string) => string | undefined): StoredPrefs {
	return {
		followed: (get(COOKIES.followed) ?? '').split(',').filter((a) => /^[A-Z]{2,4}$/.test(a)),
		scores: get(COOKIES.scores) === 'shown' ? 'shown' : 'hidden',
		cut: get(COOKIES.cut) === 'extended' ? 'extended' : 'full'
	};
}

function writeCookie(name: string, value: string) {
	document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/** Followed teams, the scores switch, the preferred cut, and this session's per-game reveals. */
export class Prefs {
	followed = $state<string[]>([]);
	scores = $state<ScoresMode>('hidden');
	cut = $state<Cut>('full');
	revealed = $state<string[]>([]);

	constructor(stored: StoredPrefs) {
		this.followed = stored.followed;
		this.scores = stored.scores;
		this.cut = stored.cut;
	}

	/** Reads this session's reveals. Call after hydration so the first client render matches the server's. */
	loadSession() {
		try {
			this.revealed = JSON.parse(sessionStorage.getItem(REVEALED) ?? '[]');
		} catch {
			this.revealed = [];
		}
	}

	shown(gameId: string): boolean {
		return this.scores === 'shown' || this.revealed.includes(gameId);
	}

	reveal(gameId: string) {
		if (this.revealed.includes(gameId)) return;
		this.revealed = [...this.revealed, gameId];
		sessionStorage.setItem(REVEALED, JSON.stringify(this.revealed));
	}

	setScores(mode: ScoresMode) {
		this.scores = mode;
		writeCookie(COOKIES.scores, mode);
	}

	setCut(cut: Cut) {
		this.cut = cut;
		writeCookie(COOKIES.cut, cut);
	}

	follows(abbr: string): boolean {
		return this.followed.includes(abbr);
	}

	toggleFollow(abbr: string) {
		this.followed = this.follows(abbr) ? this.followed.filter((a) => a !== abbr) : [...this.followed, abbr];
		writeCookie(COOKIES.followed, this.followed.join(','));
	}
}

const KEY = Symbol('prefs');

export function providePrefs(stored: StoredPrefs): Prefs {
	return setContext(KEY, new Prefs(stored));
}

export function usePrefs(): Prefs {
	return getContext<Prefs>(KEY);
}
