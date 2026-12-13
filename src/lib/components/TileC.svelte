<script lang="ts">
	import { formatDuration, formatTip, missingHighlight, pickCut, type CardGame, type Cut } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';
	import Player from './Player.svelte';
	import TeamLogo from './TeamLogo.svelte';

	let { game, now }: { game: CardGame; now: Date } = $props();
	const prefs = usePrefs();

	let chosen = $state<Cut | null>(null);
	const cut = $derived(chosen ?? prefs.cut);
	const video = $derived(pickCut(game, cut));
	const shown = $derived(prefs.shown(game.id));
	const scored = $derived(game.status === 'final' || game.status === 'live');
	const matchup = $derived(`${game.away.name} at ${game.home.name}`);
</script>

<article class="tile" class:followed={prefs.follows(game.home.abbr) || prefs.follows(game.away.abbr)}>
	{#if video}
		<Player {video} label="{matchup} highlights" sizes="(min-width: 760px) 640px, 100vw" />
	{:else}
		<div class="empty">
			<TeamLogo team={game.away} size={64} />
			<TeamLogo team={game.home} size={64} />
		</div>
	{/if}
	<div class="caption">
		<a class="matchup" href="/g/{game.id}">{matchup}</a>
		<span class="meta">
			{#if video}
				{formatDuration(video.durationS)}
			{:else if game.status === 'final'}
				{missingHighlight(game.tipUtc, now)}
			{:else if game.status === 'scheduled'}
				{formatTip(game.tipUtc)}
			{/if}
			{#if game.label}· {game.label}{/if}
		</span>
		<span class="side">
			{#if game.full && game.extended}
				<button class="pill" onclick={() => (chosen = cut === 'full' ? 'extended' : 'full')} aria-pressed={cut === 'extended'}>
					{cut === 'extended' ? 'Extended' : 'Full'}
				</button>
			{/if}
			{#if game.status === 'live'}<span class="live">Live</span>{/if}
			{#if scored}
				{#if shown}
					<span class="score">{game.away.abbr} {game.awayScore} · {game.home.abbr} {game.homeScore}</span>
				{:else}
					<button class="pill" onclick={() => prefs.reveal(game.id)}>Score<span class="visually-hidden"> for {matchup}</span></button>
				{/if}
			{/if}
		</span>
	</div>
	{#if shown && game.headline}<p class="headline">{game.headline}</p>{/if}
</article>

<style>
	.tile {
		display: grid;
		gap: 0.6rem;
		min-width: 0;
	}
	.tile :global(.frame) {
		border-radius: var(--radius);
	}
	.tile.followed :global(.frame) {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	.empty {
		aspect-ratio: 16 / 9;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 2rem;
		border-radius: var(--radius);
		background: var(--surface);
	}
	.caption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.2rem 0.6rem;
	}
	.matchup {
		font-weight: 600;
		font-size: 1.05rem;
		text-decoration: none;
	}
	.matchup:hover {
		text-decoration: underline;
	}
	.meta {
		color: var(--muted);
		font-size: var(--small);
		font-variant-numeric: tabular-nums;
	}
	.side {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		margin-left: auto;
	}
	.pill {
		padding: 0.2rem 0.7rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface-2);
		font-size: 0.8rem;
		cursor: pointer;
	}
	.score {
		font-size: var(--small);
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	.live {
		color: var(--live);
		font-size: 0.8rem;
		font-weight: 600;
	}
	.headline {
		margin: 0;
		color: var(--muted);
		font-size: var(--small);
	}
</style>
