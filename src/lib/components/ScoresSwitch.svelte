<script lang="ts">
	import { usePrefs } from '$lib/prefs.svelte';

	const prefs = usePrefs();
	const on = $derived(prefs.scores === 'shown');
</script>

<button
	class="switch"
	role="switch"
	aria-checked={on}
	onclick={() => prefs.setScores(on ? 'hidden' : 'shown')}
>
	<span class="label">Scores</span>
	<span class="value">{on ? 'shown' : 'hidden'}</span>
	<span class="track" aria-hidden="true"><span class="thumb"></span></span>
</button>

<style>
	.switch {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.3rem 0.5rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: var(--surface);
		cursor: pointer;
		font-size: var(--small);
	}
	.label {
		color: var(--muted);
	}
	.value {
		min-width: 3.1rem;
		font-weight: 600;
	}
	.track {
		position: relative;
		width: 2rem;
		height: 1.1rem;
		border-radius: 999px;
		background: var(--surface-2);
		border: 1px solid var(--line);
	}
	.thumb {
		position: absolute;
		top: 1px;
		left: 1px;
		width: 0.85rem;
		height: 0.85rem;
		border-radius: 50%;
		background: var(--muted);
		transition: translate 150ms ease;
	}
	[aria-checked='true'] .track {
		background: var(--accent);
		border-color: var(--accent);
	}
	[aria-checked='true'] .thumb {
		translate: 0.9rem 0;
		background: var(--accent-ink);
	}
</style>
