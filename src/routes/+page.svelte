<script lang="ts">
	import Night from '$lib/components/Night.svelte';
	import ShareMeta from '$lib/components/ShareMeta.svelte';
	import { nightLabel } from '$lib/night';
	import { nightShare } from '$lib/share';

	let { data } = $props();
</script>

<ShareMeta {...nightShare(data.date, `${nightLabel(data.date, data.today)} in the NBA`, data.games, data.top10)} />

<Night {...data} />
