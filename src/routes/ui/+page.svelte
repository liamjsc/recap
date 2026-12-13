<script lang="ts">
	import { UI_NAMES, UIS } from '$lib/ui';

	let { data } = $props();
</script>

<svelte:head><title>Design directions · recap</title></svelte:head>

<h1>Design directions</h1>
<p class="lede">Each link opens the night page in that direction and remembers it in this browser.</p>
<ul>
	{#each UIS as ui (ui)}
		<li>
			<a href="/?ui={ui}" data-sveltekit-reload aria-current={data.ui === ui ? 'true' : undefined}>
				<span class="key">{ui.toUpperCase()}</span>
				{UI_NAMES[ui]}
			</a>
			{#if data.ui === ui}<span class="current">current</span>{/if}
		</li>
	{/each}
</ul>

<style>
	h1 {
		margin: 1.25rem 0 0.25rem;
		font-family: var(--display);
		text-transform: var(--display-case);
	}
	.lede {
		color: var(--muted);
	}
	ul {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.5rem;
		max-width: 24rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	a {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex: 1;
		padding: 0.75rem 1rem;
		border: 1px solid var(--line);
		border-radius: var(--radius);
		background: var(--surface);
		text-decoration: none;
		font-weight: 600;
	}
	a[aria-current] {
		border-color: var(--accent);
	}
	.key {
		font-family: var(--display);
		color: var(--muted);
	}
	.current {
		color: var(--muted);
		font-size: var(--small);
	}
</style>
