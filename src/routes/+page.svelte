<script lang="ts">
	import Night from '$lib/components/Night.svelte';
	import { nightLabel } from '$lib/night';

	let { data } = $props();
</script>

<svelte:head>
	<title>recap · {nightLabel(data.date, data.today)} in the NBA</title>
</svelte:head>

<Night {...data} />
