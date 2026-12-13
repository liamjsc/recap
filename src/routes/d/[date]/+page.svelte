<script lang="ts">
	import Night from '$lib/components/Night.svelte';
	import { formatDate } from '$lib/night';

	let { data } = $props();
</script>

<svelte:head>
	<title>recap · {formatDate(data.date)}</title>
</svelte:head>

<Night {...data} />
