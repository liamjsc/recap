<script lang="ts">
	import { formatTip, missingHighlight, pickCut, resultFor, type CardGame, type Cut } from '$lib/night';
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
	const sides = $derived([
		{ team: game.away, score: game.awayScore, record: game.awayRecord },
		{ team: game.home, score: game.homeScore, record: game.homeRecord }
	]);
</script>

<article class="row" class:followed={prefs.follows(game.home.abbr) || prefs.follows(game.away.abbr)}>
	<div class="thumb">
		{#if video}
			<Player {video} label="{matchup} highlights" sizes="(min-width: 760px) 260px, 140px" />
		{:else}
			<p class="empty">
				{#if game.status === 'final'}{missingHighlight(game.tipUtc, now)}{:else if game.status === 'scheduled'}Tips {formatTip(
						game.tipUtc
					)}{:else}No highlight yet{/if}
			</p>
		{/if}
	</div>
	<button class="box" disabled={shown || !scored} onclick={() => prefs.reveal(game.id)} aria-label={shown ? matchup : `${matchup}. Show score`}>
		<span class="lines">
			{#each sides as side (side.team.id)}
				<span class="line" class:won={shown && resultFor(game, side.team.id) === 'W'}>
					<TeamLogo team={side.team} size={20} />
					<span class="name"><span class="loc">{side.team.location} </span><b>{side.team.name}</b></span>
					{#if shown && side.record}<span class="rec">({side.record})</span>{/if}
					{#if scored}
						{#if shown}<span class="pts">{side.score}</span>{:else}<span class="bar" aria-hidden="true"></span>{/if}
					{/if}
				</span>
			{/each}
		</span>
		<span class="status">
			{#if game.status === 'final'}Final{:else if game.status === 'live'}<span class="live">Live</span>{:else if game.status === 'scheduled'}{formatTip(
					game.tipUtc
				)}{:else}TBD{/if}
			{#if scored && !shown}<span class="hint">Tap for score</span>{/if}
		</span>
	</button>
	<div class="notes">
		{#if game.label}<p class="label">{game.label}</p>{/if}
		{#if shown && game.headline}<p class="headline">{game.headline}</p>{/if}
		<p class="links">
			{#if game.full && game.extended}
				<button aria-pressed={cut === 'full'} onclick={() => (chosen = 'full')}>Full</button>
				<button aria-pressed={cut === 'extended'} onclick={() => (chosen = 'extended')}>Extended</button>
				<span aria-hidden="true">·</span>
			{/if}
			<a href="/g/{game.id}">Details<span class="visually-hidden"> for {matchup}</span></a>
		</p>
	</div>
</article>

<style>
	.row {
		display: grid;
		grid-template-columns: 7.5rem minmax(0, 1fr) auto;
		grid-template-areas: 'thumb box box' 'notes notes notes';
		gap: 0.5rem 0.9rem;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--line);
	}
	.row.followed {
		box-shadow: inset 3px 0 0 var(--accent);
		padding-left: 0.6rem;
	}
	@media (min-width: 760px) {
		.row {
			grid-template-columns: 16.25rem minmax(16rem, 1fr) 7rem minmax(0, 1.3fr);
			grid-template-areas: 'thumb box box notes';
			align-items: start;
		}
	}
	.thumb {
		grid-area: thumb;
		border: 1px solid var(--line);
	}
	.empty {
		aspect-ratio: 16 / 9;
		display: grid;
		place-items: center;
		margin: 0;
		padding: 0.5rem;
		background: var(--surface-2);
		color: var(--muted);
		font-size: 0.75rem;
		text-align: center;
	}
	.box {
		grid-area: box;
		display: grid;
		grid-template-columns: subgrid;
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
	}
	.box:disabled {
		cursor: default;
	}
	.lines {
		display: grid;
		align-content: start;
		gap: 0.3rem;
	}
	.line {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		min-width: 0;
		font-size: 0.95rem;
	}
	.name {
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.name b {
		font-weight: 700;
	}
	@media (max-width: 759px) {
		.loc,
		.hint {
			display: none;
		}
	}
	.rec {
		color: var(--muted);
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
	}
	.pts,
	.bar {
		margin-left: auto;
	}
	.pts {
		min-width: 2rem;
		text-align: right;
		font-weight: 700;
		font-size: 1.05rem;
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.won .pts {
		color: var(--fg);
	}
	.bar {
		flex: none;
		width: 1.9rem;
		height: 0.95rem;
		background: var(--led-off);
	}
	.status {
		display: grid;
		align-content: start;
		gap: 0.2rem;
		font-family: var(--display);
		font-weight: 700;
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
		text-align: right;
	}
	@media (min-width: 760px) {
		.status {
			text-align: left;
		}
	}
	.live {
		color: var(--live);
	}
	.hint {
		font-family: var(--body);
		font-weight: 400;
		font-size: 0.7rem;
		color: var(--muted);
	}
	.notes {
		grid-area: notes;
		display: grid;
		gap: 0.3rem;
		font-size: var(--small);
	}
	.notes p {
		margin: 0;
	}
	.label {
		font-family: var(--display);
		font-style: italic;
		color: var(--accent);
	}
	.headline {
		font-family: var(--display);
		font-size: 1rem;
		line-height: 1.35;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		color: var(--muted);
	}
	.links button {
		padding: 0;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: pointer;
		font-size: var(--small);
	}
	.links button[aria-pressed='true'] {
		color: var(--fg);
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.links a {
		color: var(--accent);
	}
</style>
