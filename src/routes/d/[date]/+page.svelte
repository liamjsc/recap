<script lang="ts">
	import Night from '$lib/components/Night.svelte';
	import ShareMeta from '$lib/components/ShareMeta.svelte';
	import { nightShare } from '$lib/share';

	let { data } = $props();
</script>

<ShareMeta {...nightShare(data.date, 'NBA highlights', data.games, data.top10)} />

<Night {...data} />
