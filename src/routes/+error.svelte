<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status === 404 ? 'Not found' : 'Error'} · recap</title></svelte:head>

<section>
	<p class="code" aria-hidden="true">{page.status}</p>
	<h1>{page.status === 404 ? 'No page here' : 'Something broke'}</h1>
	<p>
		{#if page.status === 404}
			{page.error?.message && page.error.message !== 'Not Found' ? page.error.message : 'That address has no page.'}
		{:else}
			The server hit an error loading this page. Reload to try again.
		{/if}
	</p>
	<p class="links"><a href="/">Last night</a> · <a href="/teams">Teams</a></p>
</section>

<style>
	section {
		max-width: 32rem;
		margin: 3rem 0;
	}
	.code {
		margin: 0;
		font-family: var(--display);
		font-weight: 700;
		font-size: 5rem;
		line-height: 1;
		color: var(--led-off);
		font-variant-numeric: tabular-nums;
	}
	h1 {
		margin: 0.25rem 0 0.5rem;
		font-family: var(--display);
		text-transform: var(--display-case);
	}
	p {
		color: var(--muted);
	}
	.links a {
		color: var(--fg);
	}
</style>
