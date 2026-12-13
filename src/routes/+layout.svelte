<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import '../app.css';
	import ScoresSwitch from '$lib/components/ScoresSwitch.svelte';
	import { providePrefs } from '$lib/prefs.svelte';

	let { data, children } = $props();
	const prefs = providePrefs(untrack(() => data.prefs));
	onMount(() => prefs.loadSession());
</script>

<header class="site">
	<a class="mark" href="/">recap<span aria-hidden="true"></span></a>
	<nav>
		<a href="/teams">Teams</a>
	</nav>
	<ScoresSwitch />
</header>

<main>
	{@render children()}
</main>

<style>
	.site {
		display: flex;
		align-items: center;
		gap: 1rem;
		max-width: 80rem;
		margin: 0 auto;
		padding: 0.75rem 1rem;
		border-bottom: 1px solid var(--line);
	}
	.mark {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.6rem;
		letter-spacing: 0.02em;
		text-transform: var(--display-case);
		text-decoration: none;
		line-height: 1;
	}
	.mark span {
		display: inline-block;
		width: 0.4rem;
		height: 0.4rem;
		margin-left: 0.15rem;
		border-radius: 50%;
		background: var(--accent);
		box-shadow: 0 0 8px var(--accent);
	}
	nav {
		margin-right: auto;
	}
	nav a {
		color: var(--muted);
		text-decoration: none;
		font-weight: 500;
	}
	nav a:hover {
		color: var(--fg);
	}
	main {
		max-width: 80rem;
		margin: 0 auto;
		padding: 0 1rem;
	}
</style>
