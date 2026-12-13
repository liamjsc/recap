<script lang="ts">
	import { onMount } from 'svelte';
	import ScoreBug from '$lib/components/ScoreBug.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';
	import { buildQueue, formatDate, formatDuration, formatTotal, type QueueItem } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';
	import { loadYouTube, type YTPlayer } from '$lib/yt';

	let { data } = $props();
	const prefs = usePrefs();

	const queue = $derived(buildQueue(data.games, data.top10, prefs.followed, prefs.cut));
	const hasExtended = $derived(data.games.some((g) => g.extended));
	const total = $derived(queue.reduce((s, q) => s + (q.video.durationS ?? 0), 0));

	let currentKey = $state<string | null>(null);
	let finished = $state(false);
	const index = $derived(Math.max(0, queue.findIndex((q) => q.key === currentKey)));
	const current = $derived<QueueItem | undefined>(queue[index]);

	let host = $state<HTMLDivElement>();
	let player: YTPlayer | null = null;
	let ready = $state(false);
	let loadedId = '';

	const title = (q: QueueItem) =>
		q.kind === 'top10' ? 'Top 10 plays of the night' : `${q.game.away.name} at ${q.game.home.name}`;

	function go(i: number) {
		if (i < 0 || i >= queue.length) return;
		finished = false;
		currentKey = queue[i].key;
	}

	function onEnded() {
		if (index < queue.length - 1) go(index + 1);
		else finished = true;
	}

	onMount(() => {
		let cancelled = false;
		loadYouTube().then((YT) => {
			if (cancelled || !current || !host) return;
			loadedId = current.video.youtubeId;
			const el = document.createElement('div');
			host.append(el);
			player = new YT.Player(el, {
				videoId: loadedId,
				host: 'https://www.youtube-nocookie.com',
				playerVars: { autoplay: 1, rel: 0, playsinline: 1 },
				events: {
					onReady: () => (ready = true),
					onStateChange: (e) => {
						if (e.data === YT.PlayerState.ENDED) onEnded();
					}
				}
			});
		});
		return () => {
			cancelled = true;
			player?.destroy();
		};
	});

	$effect(() => {
		const id = current?.video.youtubeId;
		if (ready && player && id && id !== loadedId) {
			loadedId = id;
			player.loadVideoById(id);
		}
	});

	function onKey(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const target = e.target as HTMLElement;
		if (target.closest('input, textarea, select')) return;
		if (e.key === 'n' || e.key === 'N') go(index + 1);
		else if (e.key === 'p' || e.key === 'P') go(index - 1);
		else if (e.key === ' ' && player && !target.closest('button, a')) {
			e.preventDefault();
			if (player.getPlayerState() === 1) player.pauseVideo();
			else player.playVideo();
		}
	}
</script>

<svelte:window onkeydown={onKey} />
<svelte:head><title>recap · Play the night · {formatDate(data.date)}</title></svelte:head>

<header class="top">
	<a class="back" href="/d/{data.date}">← {formatDate(data.date)}</a>
	<h1>Play the night</h1>
	<p class="meta">{queue.length} videos · {formatTotal(total)}</p>
</header>

{#if queue.length === 0}
	<p class="none">No highlights for {formatDate(data.date)} yet. <a href="/d/{data.date}">See the night</a>.</p>
{:else}
	<div class="layout">
		<section class="stage" aria-label="Player">
			<div class="frame">
				<div bind:this={host}></div>
				{#if finished}
					<div class="end">
						<p>That's the night.</p>
						<button onclick={() => go(0)}>Watch again</button>
					</div>
				{/if}
			</div>
			<div class="controls">
				<button onclick={() => go(index - 1)} disabled={index === 0} aria-keyshortcuts="P">
					<span aria-hidden="true">⏮</span> Previous
				</button>
				<p class="now" aria-live="polite">
					<span class="pos">{index + 1}/{queue.length}</span>
					{current ? title(current) : ''}
				</p>
				<button onclick={() => go(index + 1)} disabled={index >= queue.length - 1} aria-keyshortcuts="N">
					Next <span aria-hidden="true">⏭</span>
				</button>
			</div>
			{#if current?.kind === 'game'}
				<div class="bug"><ScoreBug game={current.game} /></div>
			{/if}
			<p class="keys">Keys: <kbd>N</kbd> next · <kbd>P</kbd> previous · <kbd>Space</kbd> play or pause</p>
		</section>

		<aside class="queue" aria-label="Queue">
			{#if hasExtended}
				<div class="cuts" role="group" aria-label="Highlight length">
					<button aria-pressed={prefs.cut === 'full'} onclick={() => prefs.setCut('full')}>Full</button>
					<button aria-pressed={prefs.cut === 'extended'} onclick={() => prefs.setCut('extended')}>Extended</button>
				</div>
			{/if}
			<ol>
				{#each queue as q, i (q.key)}
					<li>
						<button class="item" aria-current={i === index ? 'true' : undefined} onclick={() => go(i)}>
							<span class="n">{i + 1}</span>
							{#if q.kind === 'game'}
								<span class="logos">
									<TeamLogo team={q.game.away} size={22} />
									<TeamLogo team={q.game.home} size={22} />
								</span>
								<span class="what">
									{q.game.away.abbr} at {q.game.home.abbr}
									{#if prefs.shown(q.game.id) && q.game.awayScore !== null}
										<span class="score">{q.game.awayScore}–{q.game.homeScore}</span>
									{/if}
								</span>
							{:else}
								<span class="logos top10">10</span>
								<span class="what">Top 10 plays</span>
							{/if}
							<span class="dur">{formatDuration(q.video.durationS)}</span>
						</button>
					</li>
				{/each}
			</ol>
		</aside>
	</div>
{/if}

<style>
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 1rem;
		margin: 1rem 0;
	}
	.back {
		flex: 1 1 100%;
		color: var(--muted);
		text-decoration: none;
	}
	.back:hover {
		color: var(--fg);
	}
	h1 {
		margin: 0;
		font-family: var(--display);
		font-size: clamp(2rem, 6vw, 2.8rem);
		line-height: 1;
		text-transform: var(--display-case);
	}
	.meta {
		margin: 0;
		color: var(--muted);
	}
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1rem;
		margin-bottom: 3rem;
	}
	@media (min-width: 960px) {
		.layout {
			grid-template-columns: minmax(0, 1fr) 22rem;
			align-items: start;
		}
		.queue {
			position: sticky;
			top: 1rem;
			max-height: calc(100vh - 2rem);
			overflow-y: auto;
		}
	}
	.frame {
		position: relative;
		aspect-ratio: 16 / 9;
		background: var(--board);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.frame :global(iframe),
	.frame > div {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.end {
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.75rem;
		background: rgb(6 8 12 / 0.92);
		color: var(--board-fg);
	}
	.end p {
		margin: 0;
		font-family: var(--display);
		font-size: 2rem;
		text-transform: var(--display-case);
	}
	.end button,
	.controls button {
		padding: 0.45rem 0.9rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		cursor: pointer;
		white-space: nowrap;
	}
	.controls button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.controls {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}
	.now {
		flex: 1;
		margin: 0;
		min-width: 0;
		text-align: center;
		font-family: var(--display);
		font-weight: 600;
		font-size: 1.15rem;
		text-transform: var(--display-case);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.pos {
		color: var(--accent);
		margin-right: 0.35rem;
		font-variant-numeric: tabular-nums;
	}
	.bug {
		margin-top: 0.75rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.keys {
		color: var(--muted);
		font-size: 0.8rem;
	}
	@media (hover: none) {
		.keys {
			display: none;
		}
	}
	kbd {
		padding: 0 0.3rem;
		border: 1px solid var(--line);
		border-radius: 4px;
		font-family: inherit;
	}
	.queue {
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		padding: 0.5rem;
	}
	.cuts {
		display: flex;
		gap: 0.25rem;
		margin-bottom: 0.5rem;
	}
	.cuts button {
		flex: 1;
		padding: 0.35rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: none;
		font-family: var(--display);
		font-weight: 600;
		letter-spacing: 0.05em;
		text-transform: var(--display-case);
		color: var(--muted);
		cursor: pointer;
	}
	.cuts button[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--fg);
		background: var(--surface-2);
	}
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.item {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: 100%;
		padding: 0.5rem;
		border: 0;
		border-radius: 6px;
		background: none;
		text-align: left;
		cursor: pointer;
	}
	.item:hover {
		background: var(--surface-2);
	}
	.item[aria-current] {
		background: var(--surface-2);
		box-shadow: inset 3px 0 0 var(--accent);
	}
	.n {
		width: 1.4rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
		font-size: var(--small);
	}
	.logos {
		display: flex;
		gap: 0.2rem;
	}
	.logos.top10 {
		justify-content: center;
		width: 2.95rem;
		font-family: var(--display);
		font-weight: 700;
		color: var(--accent);
	}
	.what {
		flex: 1;
		font-family: var(--display);
		font-weight: 600;
		font-size: 1.05rem;
		text-transform: var(--display-case);
		letter-spacing: 0.02em;
	}
	.score {
		margin-left: 0.3rem;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	.dur {
		color: var(--muted);
		font-size: var(--small);
		font-variant-numeric: tabular-nums;
	}
	.none {
		color: var(--muted);
	}
</style>
