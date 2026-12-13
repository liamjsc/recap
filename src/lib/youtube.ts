import { parseLongDate } from './dates';
import type { UsDate } from './types';

/** The NBA channel's uploads playlist, and the channel it belongs to (same suffix). */
export const UPLOADS = 'UUWJ2lWNubArHWmf3FIHbfcQ';
export const CHANNEL = 'UCWJ2lWNubArHWmf3FIHbfcQ';

export interface Upload {
	youtubeId: string;
	title: string;
	publishedAt: Date;
	thumbnailUrl: string;
}

/**
 * What a highlight title says. Team names are the uppercase nicknames the channel uses
 * (`TRAIL BLAZERS`, `76ERS`). `date` is null when the title leaves it off.
 */
export type ParsedTitle =
	| { kind: 'full' | 'extended'; away: string; home: string; date: UsDate | null }
	| { kind: 'top10'; date: UsDate };

function nickname(text: string): string {
	return text
		.toUpperCase()
		.replace(/[^A-Z0-9 ]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
}

/**
 * Reads the channel's highlight titles, for example
 * `EXTENDED: KNICKS at HEAT | FULL GAME HIGHLIGHTS | December 12, 2026`,
 * `SPURS vs CELTICS | EMIRATES NBA CUP CHAMPIONSHIP 🏆 | FULL GAME HIGHLIGHTS | December 11, 2026`, and
 * `NBA's Top 10 Plays of the Night | December 12, 2026`. Anything else is null.
 */
export function parseTitle(title: string): ParsedTitle | null {
	const parts = title.split('|').map((p) => p.trim());
	const date = parts.slice(1).map(parseLongDate).findLast((d) => d !== null) ?? null;
	if (/^NBA.s Top 10 Plays of the Night$/i.test(parts[0])) return date ? { kind: 'top10', date } : null;
	if (!parts.slice(1).some((p) => /FULL GAME HIGHLIGHTS/i.test(p))) return null;
	const m = /^(EXTENDED:?\s+)?(.+?)\s+(?:at|vs\.?|@)\s+(.+)$/i.exec(parts[0]);
	if (!m) return null;
	return { kind: m[1] ? 'extended' : 'full', away: nickname(m[2]), home: nickname(m[3]), date };
}

interface Thumbs {
	maxres?: { url: string };
	standard?: { url: string };
	high?: { url: string };
	medium?: { url: string };
	default?: { url: string };
}

function bestThumb(t: Thumbs | undefined, id: string): string {
	return (
		t?.maxres?.url ??
		t?.standard?.url ??
		t?.high?.url ??
		t?.medium?.url ??
		`https://i.ytimg.com/vi/${id}/hqdefault.jpg`
	);
}

/** One `playlistItems` page to uploads and the next page token. */
export function parsePlaylistPage(json: unknown): { uploads: Upload[]; next: string | null } {
	const page = json as {
		nextPageToken?: string;
		items?: {
			snippet: { title: string; publishedAt: string; thumbnails?: Thumbs; resourceId: { videoId: string } };
			contentDetails?: { videoId: string; videoPublishedAt?: string };
		}[];
	};
	const uploads = (page.items ?? []).map((item) => {
		const youtubeId = item.contentDetails?.videoId ?? item.snippet.resourceId.videoId;
		return {
			youtubeId,
			title: item.snippet.title,
			publishedAt: new Date(item.contentDetails?.videoPublishedAt ?? item.snippet.publishedAt),
			thumbnailUrl: bestThumb(item.snippet.thumbnails, youtubeId)
		};
	});
	return { uploads, next: page.nextPageToken ?? null };
}

/** One `search` response to uploads. */
export function parseSearch(json: unknown): Upload[] {
	const items =
		(
			json as {
				items?: {
					id: { videoId?: string };
					snippet: { title: string; publishedAt: string; thumbnails?: Thumbs };
				}[];
			}
		).items ?? [];
	return items.flatMap((item) =>
		item.id.videoId
			? [
					{
						youtubeId: item.id.videoId,
						title: decodeEntities(item.snippet.title),
						publishedAt: new Date(item.snippet.publishedAt),
						thumbnailUrl: bestThumb(item.snippet.thumbnails, item.id.videoId)
					}
				]
			: []
	);
}

/** Search snippets HTML-escape titles (`NBA&#39;s`); playlist snippets do not. */
function decodeEntities(text: string): string {
	return text
		.replace(/&#39;/g, "'")
		.replace(/&quot;/g, '"')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>');
}

/** ISO 8601 `PT1H2M3S` to seconds. */
export function parseDuration(iso: string): number | null {
	const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
	if (!m) return null;
	const [d, h, min, s] = m.slice(1).map((x) => Number(x ?? 0));
	return ((d * 24 + h) * 60 + min) * 60 + s;
}

/** A `videos?part=contentDetails` response to seconds by video id. */
export function parseDurations(json: unknown): Map<string, number> {
	const items = (json as { items?: { id: string; contentDetails: { duration: string } }[] }).items ?? [];
	return new Map(
		items.flatMap((item) => {
			const s = parseDuration(item.contentDetails.duration);
			return s === null ? [] : [[item.id, s] as const];
		})
	);
}
