<script lang="ts">
	import {
		formatDate,
		formatTip,
		formatTotal,
		nightLabel,
		orderGames,
		pickCut,
		type CardGame,
		type DayCount,
		type VideoLite
	} from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';
	import type { UsDate } from '$lib/types';
	import DateStrip from './DateStrip.svelte';
	import GameCard from './GameCard.svelte';
	import Top10Card from './Top10Card.svelte';

	let {
		date,
		games,
		top10,
		strip,
		nextDate,
		today,
		now
	}: {
		date: UsDate;
		games: CardGame[];
		top10: VideoLite | null;
		strip: DayCount[];
		nextDate: UsDate | null;
		today: UsDate;
		now: Date;
	} = $props();

	const prefs = usePrefs();
	const ordered = $derived(orderGames(games, prefs.followed));
	const videos = $derived(games.flatMap((g) => pickCut(g, prefs.cut) ?? []));
	const seconds = $derived(
		[...videos, ...(top10 ? [top10] : [])].reduce((sum, v) => sum + (v.durationS ?? 0), 0)
	);
	const firstTip = $derived(games.find((g) => g.status === 'scheduled')?.tipUtc);
</script>

<header class="night">
	<div class="title">
		<p class="eyebrow">{nightLabel(date, today)}</p>
		<h1>{formatDate(date)}</h1>
		<p class="meta">
			{#if games.length === 0}
				No games
			{:else}
				{games.length}
				{games.length === 1 ? 'game' : 'games'}
				{#if seconds}· {formatTotal(seconds)} of highlights{:else if firstTip}· first tip {formatTip(firstTip)}{/if}
			{/if}
		</p>
	</div>
	{#if videos.length}
		<a class="play" href="/watch/{date}"><span aria-hidden="true"></span>Play the night</a>
	{/if}
</header>

<DateStrip {date} {strip} {today} />

{#if games.length === 0}
	<p class="none">
		No NBA games on {formatDate(date)}.
		{#if nextDate}
			Next game <a href="/d/{nextDate}">{formatDate(nextDate, 'short')}</a>.
		{/if}
	</p>
{:else}
	<section class="grid" aria-label="Games">
		{#if top10}<Top10Card video={top10} {date} />{/if}
		{#each ordered as game (game.id)}
			<GameCard {game} {now} />
		{/each}
	</section>
{/if}

<style>
	.night {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem 2rem;
		margin: 1.25rem 0 1rem;
	}
	.eyebrow {
		margin: 0;
		font-family: var(--display);
		font-weight: 600;
		font-size: 0.95rem;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent);
	}
	h1 {
		margin: 0.1rem 0 0.2rem;
		font-family: var(--display);
		font-weight: 700;
		font-size: clamp(2.1rem, 7vw, 3.4rem);
		line-height: 0.95;
		text-transform: uppercase;
		letter-spacing: 0.01em;
	}
	.meta {
		margin: 0;
		color: var(--muted);
	}
	.play {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.7rem 1.2rem 0.7rem 1rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--accent-ink);
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.2rem;
		letter-spacing: 0.05em;
		text-transform: uppercase;
		text-decoration: none;
		box-shadow: 0 0 24px rgb(255 179 38 / 0.25);
	}
	.play span {
		border-style: solid;
		border-width: 0.45rem 0 0.45rem 0.75rem;
		border-color: transparent transparent transparent currentColor;
	}
	.play:hover {
		filter: brightness(1.08);
	}
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr));
		gap: 1rem;
		margin: 1.25rem 0 3rem;
	}
	.none {
		margin: 2rem 0;
		color: var(--muted);
	}
</style>
