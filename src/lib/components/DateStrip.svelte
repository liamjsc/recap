<script lang="ts">
	import { addDays } from '$lib/dates';
	import type { DayCount } from '$lib/night';
	import type { UsDate } from '$lib/types';

	let { date, strip, today }: { date: UsDate; strip: DayCount[]; today: UsDate } = $props();

	const weekday = (d: UsDate) =>
		new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
	const day = (d: UsDate) => Number(d.slice(8));
</script>

<nav class="strip" aria-label="Choose a date">
	<a class="arrow" href="/d/{addDays(date, -1)}" aria-label="Previous day" data-sveltekit-noscroll>‹</a>
	{#each strip as d (d.date)}
		<a
			class="day"
			class:empty={d.count === 0}
			class:today={d.date === today}
			href="/d/{d.date}"
			aria-current={d.date === date ? 'date' : undefined}
			aria-label="{weekday(d.date)} {d.date}, {d.count} games"
			data-sveltekit-noscroll
		>
			<span class="wd">{weekday(d.date)}</span>
			<span class="n">{day(d.date)}</span>
			<span class="count">{d.count || '·'}</span>
		</a>
	{/each}
	<a class="arrow" href="/d/{addDays(date, 1)}" aria-label="Next day" data-sveltekit-noscroll>›</a>
</nav>

<style>
	.strip {
		display: grid;
		grid-template-columns: 1.75rem repeat(7, minmax(0, 1fr)) 1.75rem;
		gap: 0.25rem;
		max-width: 34rem;
	}
	a {
		text-decoration: none;
		border-radius: 8px;
	}
	.arrow {
		display: grid;
		place-items: center;
		font-size: 1.5rem;
		color: var(--muted);
	}
	.arrow:hover {
		color: var(--fg);
	}
	.day {
		display: grid;
		justify-items: center;
		padding: 0.35rem 0 0.3rem;
		border: 1px solid transparent;
		font-family: var(--display);
		text-transform: var(--display-case);
	}
	.day:hover {
		border-color: var(--line);
	}
	.day[aria-current] {
		background: var(--surface-2);
		border-color: var(--accent);
	}
	.wd {
		font-size: 0.75rem;
		letter-spacing: 0.06em;
		color: var(--muted);
	}
	.today .wd {
		color: var(--accent);
	}
	.n {
		font-size: 1.35rem;
		font-weight: 700;
		line-height: 1.1;
		font-variant-numeric: tabular-nums;
	}
	.count {
		font-size: 0.7rem;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.empty .n {
		color: var(--muted);
	}
</style>
