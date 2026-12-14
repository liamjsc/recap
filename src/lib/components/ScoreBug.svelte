<script lang="ts">
	import { formatTip, resultFor, type CardGame } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';
	import TeamLogo from './TeamLogo.svelte';

	let { game }: { game: CardGame } = $props();
	const prefs = usePrefs();

	const shown = $derived(prefs.shown(game.id));
	const scored = $derived(game.status === 'final' || game.status === 'live');
	const sides = $derived([
		{ team: game.away, score: game.awayScore, record: game.awayRecord },
		{ team: game.home, score: game.homeScore, record: game.homeRecord }
	]);
	const matchup = $derived(`${game.away.name} at ${game.home.name}`);
</script>

<button
	class="bug"
	disabled={shown || !scored}
	onclick={() => prefs.reveal(game.id)}
	aria-label={shown ? matchup : `${matchup}. Show score`}
>
	<span class="rows">
		{#each sides as side (side.team.id)}
			<span class="row" class:lost={shown && resultFor(game, side.team.id) === 'L'} style="--team: #{side.team.color}">
				<TeamLogo team={side.team} size={26} board />
				<span class="abbr">{side.team.abbr}</span>
				<span class="name">{side.team.name}</span>
				{#if shown && side.record}<span class="record">{side.record}</span>{/if}
				{#if scored}
					<span class="score" class:off={!shown} aria-hidden={!shown}>{shown ? side.score : '88'}</span>
				{/if}
			</span>
		{/each}
	</span>
	<span class="state">
		{#if game.status === 'final'}
			<strong>Final</strong>
		{:else if game.status === 'live'}
			<strong class="live">Live</strong>
		{:else if game.status === 'scheduled'}
			<strong class="tip">{formatTip(game.tipUtc)}</strong>
		{:else}
			<strong>TBD</strong>
		{/if}
		{#if scored && !shown}<span class="hint">Tap for score</span>{/if}
	</span>
</button>

<style>
	.bug {
		display: grid;
		grid-template-columns: 1fr auto;
		width: 100%;
		padding: 0;
		border: 0;
		border-top: 1px solid var(--board-line);
		background: var(--board);
		color: var(--board-fg);
		text-align: left;
		cursor: pointer;
	}
	.bug:disabled {
		cursor: default;
	}
	.bug:focus-visible {
		outline-offset: -3px;
	}
	.rows {
		display: grid;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		min-width: 0;
		padding: 0.4rem 0.75rem;
		box-shadow: inset 4px 0 0 var(--team);
		transition: opacity 200ms ease;
	}
	.row + .row {
		border-top: 1px solid var(--board-line);
	}
	.row.lost {
		opacity: 0.5;
	}
	.abbr,
	.score,
	.state strong {
		font-family: var(--display);
		font-weight: 700;
		text-transform: var(--display-case);
		letter-spacing: 0.03em;
	}
	.abbr {
		font-size: 1.2rem;
		width: 2.9rem;
	}
	.name {
		color: var(--board-muted);
		font-size: var(--small);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.record {
		color: var(--board-muted);
		font-size: 0.8rem;
		font-variant-numeric: tabular-nums;
	}
	.score {
		margin-left: auto;
		min-width: 2.6rem;
		text-align: right;
		font-size: 1.6rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		color: var(--led-on);
		text-shadow: 0 0 12px rgb(255 179 38 / 0.35);
		transition: color 250ms ease, text-shadow 250ms ease;
	}
	.score.off {
		color: var(--led-off);
		text-shadow: none;
	}
	.state {
		display: grid;
		align-content: center;
		justify-items: center;
		gap: 0.15rem;
		min-width: 5.5rem;
		padding: 0 0.75rem;
		border-left: 1px solid var(--board-line);
		text-align: center;
	}
	.state strong {
		font-size: 1.05rem;
	}
	.tip {
		font-variant-numeric: tabular-nums;
	}
	.live {
		color: var(--live);
	}
	.live::before {
		content: '';
		display: inline-block;
		width: 0.5rem;
		height: 0.5rem;
		margin-right: 0.3rem;
		border-radius: 50%;
		background: var(--live);
		vertical-align: 0.1em;
	}
	.hint {
		font-size: 0.7rem;
		color: var(--board-muted);
		text-transform: var(--display-case);
		letter-spacing: 0.06em;
	}
</style>
