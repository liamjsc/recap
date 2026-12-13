<script lang="ts">
	import { page } from '$app/state';
	import Player from '$lib/components/Player.svelte';
	import ScoreBug from '$lib/components/ScoreBug.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';
	import { formatDate, missingHighlight, pickCut, type Cut } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';

	let { data } = $props();
	const prefs = usePrefs();
	let chosen = $state<Cut | null>(null);

	const game = $derived(data.game);
	const cut = $derived(chosen ?? prefs.cut);
	const video = $derived(pickCut(game, cut));
	const matchup = $derived(`${game.away.name} at ${game.home.name}`);
	const title = $derived(`${matchup} · ${formatDate(game.date)}`);
	const image = $derived((game.full ?? game.extended)?.thumbnailUrl);
</script>

<svelte:head>
	<title>recap · {title}</title>
	<meta property="og:title" content={title} />
	<meta property="og:description" content="Full-game highlights from the NBA, with the score hidden until you ask." />
	<meta property="og:url" content={page.url.href} />
	<meta property="og:type" content="video.other" />
	{#if image}
		<meta property="og:image" content={image} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>

<nav class="crumbs">
	<a href="/d/{game.date}">← {formatDate(game.date)}</a>
</nav>

<article style="--away: #{game.away.color}; --home: #{game.home.color}">
	<header>
		{#if game.label}<p class="eyebrow">{game.label}</p>{/if}
		<h1>
			<a href="/t/{game.away.abbr.toLowerCase()}"><TeamLogo team={game.away} size={40} />{game.away.name}</a>
			<span class="at">at</span>
			<a href="/t/{game.home.abbr.toLowerCase()}"><TeamLogo team={game.home} size={40} />{game.home.name}</a>
		</h1>
	</header>

	<div class="stage">
		{#if video}
			<Player {video} label="{matchup}, {cut} highlights" sizes="(min-width: 960px) 900px, 100vw" />
		{:else}
			<p class="empty">
				{game.status === 'final' ? missingHighlight(game.tipUtc, data.now) : 'The highlight posts after the final.'}
			</p>
		{/if}
		{#if game.full && game.extended}
			<div class="cuts" role="group" aria-label="Highlight length">
				<button aria-pressed={cut === 'full'} onclick={() => (chosen = 'full')}>Full game</button>
				<button aria-pressed={cut === 'extended'} onclick={() => (chosen = 'extended')}>Extended</button>
			</div>
		{/if}
	</div>

	<div class="board">
		<ScoreBug {game} />
	</div>
	{#if prefs.shown(game.id) && game.headline}
		<p class="headline">{game.headline}</p>
	{/if}
</article>

<style>
	.crumbs {
		margin: 1rem 0 0.5rem;
	}
	.crumbs a {
		color: var(--muted);
		text-decoration: none;
	}
	.crumbs a:hover {
		color: var(--fg);
	}
	article {
		max-width: 60rem;
		margin-bottom: 3rem;
	}
	.eyebrow {
		margin: 0;
		font-family: var(--display);
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: var(--display-case);
		color: var(--accent);
	}
	h1 {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.75rem;
		margin: 0.2rem 0 1rem;
		font-family: var(--display);
		font-size: clamp(1.8rem, 6vw, 2.8rem);
		line-height: 1;
		text-transform: var(--display-case);
	}
	h1 a {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		text-decoration: none;
	}
	h1 a:hover {
		text-decoration: underline;
	}
	.at {
		color: var(--muted);
		font-size: 0.6em;
	}
	.stage {
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--line);
		background: var(--surface);
	}
	.empty {
		aspect-ratio: 16 / 9;
		display: grid;
		place-items: center;
		margin: 0;
		background: var(--board);
		color: var(--board-muted);
	}
	.cuts {
		display: flex;
		gap: 0.25rem;
		padding: 0.5rem;
	}
	.cuts button {
		padding: 0.3rem 0.8rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: none;
		font-family: var(--display);
		font-weight: 600;
		font-size: 1rem;
		letter-spacing: 0.05em;
		text-transform: var(--display-case);
		color: var(--muted);
		cursor: pointer;
	}
	.cuts button[aria-pressed='true'] {
		background: var(--surface-2);
		color: var(--fg);
		border-color: var(--accent);
	}
	.board {
		margin-top: 1rem;
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--line);
	}
	.headline {
		color: var(--muted);
		max-width: 40rem;
	}
</style>
