export type Conference = 'East' | 'West';
export type GameStatus = 'scheduled' | 'live' | 'final' | 'other';
export type VideoKind = 'full' | 'extended' | 'top10';
export type SyncKind = 'scores' | 'videos' | 'backfill' | 'schedule';

/** A US calendar date, `YYYY-MM-DD`, as ESPN groups games (Eastern time). */
export type UsDate = string;

export interface Team {
	id: string;
	abbr: string;
	name: string;
	location: string;
	fullName: string;
	conference: Conference;
	division: string;
	color: string;
	altColor: string;
	logoUrl: string;
}

export interface Game {
	id: string;
	date: UsDate;
	tipUtc: Date;
	homeId: string;
	awayId: string;
	status: GameStatus;
	homeScore: number | null;
	awayScore: number | null;
	homeRecord: string | null;
	awayRecord: string | null;
	headline: string | null;
	label: string | null;
	season: number;
	seasonType: number;
}

export interface Video {
	gameId: string | null;
	kind: VideoKind;
	youtubeId: string;
	title: string;
	publishedAt: Date;
	thumbnailUrl: string;
	durationS: number | null;
	date: UsDate;
}

export interface SyncDetail {
	days?: UsDate[];
	games?: number;
	pages?: number;
	videosSeen?: number;
	videosMatched?: number;
	durations?: number;
	unmatched?: string[];
	searched?: string[];
	quota?: number;
	errors?: string[];
}
