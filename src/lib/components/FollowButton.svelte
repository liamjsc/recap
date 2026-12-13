<script lang="ts">
	import { usePrefs } from '$lib/prefs.svelte';

	let { abbr, name }: { abbr: string; name: string } = $props();
	const prefs = usePrefs();
	const on = $derived(prefs.follows(abbr));
</script>

<button class="follow" aria-pressed={on} onclick={() => prefs.toggleFollow(abbr)}>
	<span aria-hidden="true">{on ? '★' : '☆'}</span>
	{on ? 'Following' : 'Follow'}<span class="visually-hidden"> {name}</span>
</button>

<style>
	.follow {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.25rem 0.65rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		background: none;
		font-size: var(--small);
		cursor: pointer;
		white-space: nowrap;
	}
	.follow[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--accent);
	}
</style>
