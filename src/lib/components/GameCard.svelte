<script lang="ts">
	import { formatTip, missingHighlight, pickCut, type CardGame, type Cut } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';
	import Player from './Player.svelte';
	import ScoreBug from './ScoreBug.svelte';
	import TeamLogo from './TeamLogo.svelte';

	let { game, now }: { game: CardGame; now: Date } = $props();
	const prefs = usePrefs();

	let chosen = $state<Cut | null>(null);
	const cut = $derived(chosen ?? prefs.cut);
	const video = $derived(pickCut(game, cut));
	const shown = $derived(prefs.shown(game.id));
	const followed = $derived(prefs.follows(game.home.abbr) || prefs.follows(game.away.abbr));
	const matchup = $derived(`${game.away.name} at ${game.home.name}`);
</script>

<article class="card" class:followed style="--away: #{game.away.color}; --home: #{game.home.color}">
	<div class="media">
		{#if video}
			<Player {video} label="{matchup}, {cut === 'extended' && game.extended ? 'extended' : 'full game'} highlights" />
		{:else}
			<div class="empty">
				<div class="logos">
					<TeamLogo team={game.away} size={56} board />
					<span>at</span>
					<TeamLogo team={game.home} size={56} board />
				</div>
				<p>
					{#if game.status === 'final'}
						{missingHighlight(game.tipUtc, now)}
					{:else if game.status === 'live'}
						Highlight posts after the final
					{:else if game.status === 'scheduled'}
						Tips {formatTip(game.tipUtc)}
					{:else}
						Not played as scheduled
					{/if}
				</p>
			</div>
		{/if}
		{#if game.label}<span class="label">{game.label}</span>{/if}
	</div>
	<ScoreBug {game} />
	<footer>
		{#if shown && game.headline}<p class="headline">{game.headline}</p>{/if}
		{#if game.full && game.extended}
			<div class="cuts" role="group" aria-label="Highlight length">
				<button aria-pressed={cut === 'full'} onclick={() => (chosen = 'full')}>Full</button>
				<button aria-pressed={cut === 'extended'} onclick={() => (chosen = 'extended')}>Extended</button>
			</div>
		{/if}
		<a class="details" href="/g/{game.id}">Details<span class="visually-hidden"> for {matchup}</span></a>
	</footer>
</article>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		background: var(--surface);
		border-radius: var(--radius);
		overflow: hidden;
		border: 1px solid var(--line);
		background-image: linear-gradient(90deg, var(--away) 0 50%, var(--home) 50% 100%);
		background-size: 100% 3px;
		background-repeat: no-repeat;
		padding-top: 3px;
	}
	.card.followed {
		border-color: var(--accent);
	}
	.media {
		position: relative;
	}
	.empty {
		aspect-ratio: 16 / 9;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 0.75rem;
		background:
			radial-gradient(circle at 25% 50%, color-mix(in srgb, var(--away) 22%, transparent), transparent 55%),
			radial-gradient(circle at 75% 50%, color-mix(in srgb, var(--home) 22%, transparent), transparent 55%),
			var(--board);
		text-align: center;
	}
	.logos {
		display: flex;
		align-items: center;
		gap: 1rem;
		font-family: var(--display);
		color: var(--board-muted);
		text-transform: var(--display-case);
	}
	.empty p {
		margin: 0;
		color: var(--board-muted);
		font-size: var(--small);
	}
	.label {
		position: absolute;
		top: 0.5rem;
		left: 0.5rem;
		padding: 0.1rem 0.45rem;
		border-radius: 4px;
		background: rgb(6 8 12 / 0.85);
		color: #f4f5f7;
		font-family: var(--display);
		font-weight: 600;
		font-size: 0.8rem;
		letter-spacing: 0.06em;
		text-transform: var(--display-case);
		pointer-events: none;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.75rem;
		min-height: 2.75rem;
		margin-top: auto;
		padding: 0.5rem 0.75rem;
		border-top: 1px solid var(--line);
	}
	.headline {
		flex: 1 1 100%;
		margin: 0;
		font-size: var(--small);
		color: var(--muted);
	}
	.cuts {
		display: inline-flex;
		border: 1px solid var(--line);
		border-radius: 6px;
		overflow: hidden;
	}
	.cuts button {
		padding: 0.2rem 0.65rem;
		border: 0;
		background: none;
		font-family: var(--display);
		font-weight: 600;
		font-size: 0.9rem;
		letter-spacing: 0.05em;
		text-transform: var(--display-case);
		color: var(--muted);
		cursor: pointer;
	}
	.cuts button[aria-pressed='true'] {
		background: var(--surface-2);
		color: var(--fg);
	}
	.details {
		margin-left: auto;
		font-size: var(--small);
		color: var(--muted);
		text-decoration: none;
	}
	.details:hover {
		color: var(--fg);
		text-decoration: underline;
	}
</style>
