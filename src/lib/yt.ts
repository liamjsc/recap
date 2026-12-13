/** The slice of the YouTube IFrame Player API that Play the night uses. */
export interface YTPlayer {
	loadVideoById(id: string): void;
	cueVideoById(id: string): void;
	playVideo(): void;
	pauseVideo(): void;
	getPlayerState(): number;
	destroy(): void;
}

interface YTNamespace {
	Player: new (
		el: HTMLElement,
		opts: {
			videoId: string;
			host?: string;
			playerVars?: Record<string, string | number>;
			events?: { onReady?: () => void; onStateChange?: (e: { data: number }) => void };
		}
	) => YTPlayer;
	PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
}

declare global {
	interface Window {
		YT?: YTNamespace;
		onYouTubeIframeAPIReady?: () => void;
	}
}

let loading: Promise<YTNamespace> | null = null;

/** Loads `iframe_api` once per page and resolves when `YT.Player` is ready. */
export function loadYouTube(): Promise<YTNamespace> {
	loading ??= new Promise((resolve, reject) => {
		if (window.YT?.Player) return resolve(window.YT);
		window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
		const script = document.createElement('script');
		script.src = 'https://www.youtube.com/iframe_api';
		script.onerror = () => reject(new Error('Could not load the YouTube player'));
		document.head.append(script);
	});
	return loading;
}
