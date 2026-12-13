<script lang="ts">
	import { formatDate, type VideoLite } from '$lib/night';
	import type { UsDate } from '$lib/types';
	import Player from './Player.svelte';

	let { video, date }: { video: VideoLite; date: UsDate } = $props();
</script>

<article class="card">
	<Player {video} label="Top 10 plays of the night, {formatDate(date)}" />
	<div class="bug">
		<strong>Top 10</strong>
		<span>Plays of the night</span>
	</div>
</article>

<style>
	.card {
		display: flex;
		flex-direction: column;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
		overflow: hidden;
		border-top: 3px solid var(--accent);
	}
	.bug {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.7rem 0.75rem;
		background: var(--board);
		border-top: 1px solid var(--board-line);
	}
	strong {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.6rem;
		line-height: 1;
		color: var(--led-on);
		text-transform: var(--display-case);
	}
	span {
		font-family: var(--display);
		font-weight: 600;
		font-size: 1.05rem;
		text-transform: var(--display-case);
		letter-spacing: 0.05em;
		color: var(--board-muted);
	}
</style>
