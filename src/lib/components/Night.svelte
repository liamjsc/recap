<script lang="ts">
	import { addDays } from '$lib/dates';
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
	import type { Ui } from '$lib/ui';
	import DateStrip from './DateStrip.svelte';
	import GameCard from './GameCard.svelte';
	import Player from './Player.svelte';
	import RowB from './RowB.svelte';
	import TileC from './TileC.svelte';
	import Top10Card from './Top10Card.svelte';

	let {
		date,
		games,
		top10,
		strip,
		nextDate,
		today,
		now,
		ui,
		stale
	}: {
		date: UsDate;
		games: CardGame[];
		top10: VideoLite | null;
		strip: DayCount[];
		nextDate: UsDate | null;
		today: UsDate;
		now: Date;
		ui: Ui;
		stale: string | null;
	} = $props();

	const prefs = usePrefs();
	const ordered = $derived(orderGames(games, prefs.followed));
	const videos = $derived(games.flatMap((g) => pickCut(g, prefs.cut) ?? []));
	const seconds = $derived(
		[...videos, ...(top10 ? [top10] : [])].reduce((sum, v) => sum + (v.durationS ?? 0), 0)
	);
	const firstTip = $derived(games.find((g) => g.status === 'scheduled')?.tipUtc);
	/** The night shown is over a week old, so the league is on a break or between seasons. */
	const longGap = $derived(games.length > 0 && date < addDays(today, -7));
	const poster = $derived(
		ordered.map((g) => pickCut(g, prefs.cut)).find((v) => v)?.thumbnailUrl ?? top10?.thumbnailUrl
	);
</script>

{#snippet meta()}
	{#if games.length === 0}
		No games
	{:else}
		{games.length}
		{games.length === 1 ? 'game' : 'games'}
		{#if seconds}· {formatTotal(seconds)} of highlights{:else if firstTip}· first tip {formatTip(firstTip)}{/if}
	{/if}
	{#if stale}<span class="stale">· {stale}</span>{/if}
{/snippet}

{#if ui === 'c'}
	<header class="hero" style:--poster={poster ? `url(${poster})` : 'none'}>
		<div class="hero-text">
			<p class="eyebrow">{nightLabel(date, today)}</p>
			<h1>{formatDate(date)}</h1>
			<p class="meta">{@render meta()}</p>
			{#if videos.length}
				<a class="play" href="/watch/{date}"><span aria-hidden="true"></span>Play the night</a>
			{/if}
		</div>
	</header>
{:else}
<header class="night">
	<div class="title">
		<p class="eyebrow">{nightLabel(date, today)}</p>
		<h1>{formatDate(date)}</h1>
		<p class="meta">{@render meta()}</p>
	</div>
	{#if videos.length}
		<a class="play" href="/watch/{date}"><span aria-hidden="true"></span>Play the night</a>
	{/if}
</header>
{/if}

<DateStrip {date} {strip} {today} />

{#if longGap}
	<p class="gap">
		No games since {formatDate(date, 'short')}.
		{#if nextDate}
			Next game <a href="/d/{nextDate}">{formatDate(nextDate, 'short')}</a>.
		{:else}
			The next schedule shows here a week before tip-off.
		{/if}
	</p>
{/if}

{#if games.length === 0 && date > addDays(today, 7)}
	<p class="none">Games for {formatDate(date)} load here a week ahead, when the schedule sync reaches them.</p>
{:else if games.length === 0}
	<p class="none">
		No NBA games on {formatDate(date)}.
		{#if nextDate}
			Next game <a href="/d/{nextDate}">{formatDate(nextDate, 'short')}</a>.
		{:else}
			Nothing is scheduled after this date yet. The schedule loads a week ahead.
		{/if}
	</p>
{:else if ui === 'b'}
	<section class="paper" aria-label="Games">
		{#if top10}
			<article class="top10-row">
				<div class="thumb"><Player video={top10} label="Top 10 plays of the night" sizes="(min-width: 760px) 260px, 140px" /></div>
				<p><strong>Top 10</strong> plays of the night</p>
			</article>
		{/if}
		{#each ordered as game (game.id)}
			<RowB {game} {now} />
		{/each}
	</section>
{:else if ui === 'c'}
	<section class="tiles" aria-label="Games">
		{#if top10}
			<article class="top10-tile">
				<Player video={top10} label="Top 10 plays of the night" sizes="(min-width: 760px) 640px, 100vw" />
				<p><strong>Top 10 plays of the night</strong></p>
			</article>
		{/if}
		{#each ordered as game (game.id)}
			<TileC {game} {now} />
		{/each}
	</section>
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
		text-transform: var(--display-case);
		color: var(--accent);
	}
	h1 {
		margin: 0.1rem 0 0.2rem;
		font-family: var(--display);
		font-weight: 700;
		font-size: clamp(2.1rem, 7vw, 3.4rem);
		line-height: 0.95;
		text-transform: var(--display-case);
		letter-spacing: 0.01em;
	}
	.meta {
		margin: 0;
		color: var(--muted);
	}
	.stale {
		white-space: nowrap;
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
		text-transform: var(--display-case);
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
	.gap {
		margin: 1rem 0 0;
		padding: 0.6rem 0.9rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--muted);
	}

	:global([data-ui='b']) .night {
		align-items: center;
		padding-bottom: 0.75rem;
		border-bottom: 3px double var(--fg);
	}
	:global([data-ui='b']) .eyebrow {
		font-family: var(--body);
		font-size: 0.75rem;
		font-weight: 700;
		letter-spacing: 0.2em;
	}
	:global([data-ui='b']) h1 {
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.05;
	}
	:global([data-ui='b']) .play {
		border-radius: 2px;
		box-shadow: none;
		font-family: var(--body);
		font-size: 1rem;
		letter-spacing: 0.02em;
	}
	.paper {
		margin: 0.5rem 0 3rem;
		border-top: 1px solid var(--fg);
	}
	.top10-row {
		display: grid;
		grid-template-columns: 7.5rem 1fr;
		gap: 0.9rem;
		align-items: center;
		padding: 0.85rem 0;
		border-bottom: 1px solid var(--line);
	}
	@media (min-width: 760px) {
		.top10-row {
			grid-template-columns: 16.25rem 1fr;
		}
	}
	.top10-row p {
		margin: 0;
		font-family: var(--display);
		font-size: 1.3rem;
	}
	.top10-row strong {
		color: var(--accent);
	}

	.hero {
		position: relative;
		display: grid;
		align-items: end;
		min-height: min(68vh, 34rem);
		margin: 0 -1rem 1rem;
		padding: 1.5rem 1rem;
		background:
			linear-gradient(to top, var(--bg) 4%, rgb(5 5 6 / 0.55) 45%, rgb(5 5 6 / 0.15)),
			linear-gradient(to right, rgb(5 5 6 / 0.85), transparent 70%),
			var(--poster) center / cover no-repeat,
			var(--surface);
	}
	@media (min-width: 82rem) {
		.hero {
			margin: 0 0 1rem;
			border-radius: var(--radius);
		}
	}
	.hero-text {
		max-width: 36rem;
	}
	.hero .eyebrow {
		color: var(--muted);
		letter-spacing: 0.04em;
		font-weight: 400;
	}
	.hero h1 {
		font-weight: 700;
		letter-spacing: -0.02em;
		font-size: clamp(2.2rem, 8vw, 4rem);
	}
	.hero .meta {
		margin-bottom: 1.25rem;
	}
	.hero .play {
		border-radius: 8px;
		box-shadow: none;
		font-family: var(--body);
		font-weight: 600;
		font-size: 1.1rem;
		letter-spacing: 0;
		padding: 0.85rem 1.6rem 0.85rem 1.3rem;
	}
	.tiles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 30rem), 1fr));
		gap: 2rem 1.25rem;
		margin: 1.5rem 0 3rem;
	}
	.top10-tile {
		display: grid;
		gap: 0.6rem;
	}
	.top10-tile :global(.frame) {
		border-radius: var(--radius);
	}
	.top10-tile p {
		margin: 0;
		font-size: 1.05rem;
	}
</style>
