import { formatDate, formatTotal, pickCut, type CardGame, type VideoLite } from './night';
import type { UsDate } from './types';

/** The share card for a night: the Top 10 thumbnail, or the first game's. No scores. */
export function nightShare(date: UsDate, label: string, games: CardGame[], top10: VideoLite | null) {
	const videos = games.flatMap((g) => pickCut(g, 'full') ?? []);
	const seconds = [...videos, ...(top10 ? [top10] : [])].reduce((s, v) => s + (v.durationS ?? 0), 0);
	const count = `${games.length} ${games.length === 1 ? 'game' : 'games'}`;
	return {
		title: `${label} in the NBA · ${formatDate(date)}`,
		description: seconds
			? `${count}, ${formatTotal(seconds)} of full-game highlights from the NBA, scores hidden until you ask.`
			: games.length
				? `${count} on the schedule. Highlights post after each final.`
				: `No NBA games listed for ${formatDate(date)}.`,
		image: (top10 ?? videos[0])?.thumbnailUrl ?? null
	};
}
