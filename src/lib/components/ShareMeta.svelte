<script lang="ts">
	import { page } from '$app/state';

	/** Share tags. Titles and descriptions never carry a score; a video image is the highlight's thumbnail. */
	let {
		title,
		description,
		image,
		wide = true
	}: { title: string; description: string; image?: string | null; wide?: boolean } = $props();
</script>

<svelte:head>
	<title>{title} · recap</title>
	<meta name="description" content={description} />
	<meta property="og:site_name" content="recap" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={page.url.origin + page.url.pathname} />
	<meta property="og:type" content="website" />
	{#if image}<meta property="og:image" content={image} />{/if}
	<meta name="twitter:card" content={image && wide ? 'summary_large_image' : 'summary'} />
</svelte:head>
