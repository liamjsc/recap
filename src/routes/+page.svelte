<script lang="ts">
	let { data } = $props();
</script>

<svelte:head><title>recap</title></svelte:head>

<main>
	<h1>recap</h1>
	<p>Last night in the NBA, in one sitting. Rebuilding; {data.teams.length} teams loaded.</p>
	<ul>
		{#each data.teams as team (team.id)}
			<li>
				<img src={team.logoUrl} alt="" width="24" height="24" loading="lazy" />
				{team.fullName} <span>{team.conference} · {team.division}</span>
			</li>
		{/each}
	</ul>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 1.5rem 1rem;
	}
	ul {
		list-style: none;
		padding: 0;
		display: grid;
		gap: 0.25rem;
	}
	li {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	span {
		color: var(--muted);
		font-size: 0.875rem;
	}
</style>
