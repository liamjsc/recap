<script lang="ts">
	import FollowButton from '$lib/components/FollowButton.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';

	let { data } = $props();
	const conferences = $derived(
		(['East', 'West'] as const).map((conference) => {
			const teams = data.teams.filter((t) => t.conference === conference);
			const divisions = [...new Set(teams.map((t) => t.division))];
			return { conference, divisions: divisions.map((d) => ({ name: d, teams: teams.filter((t) => t.division === d) })) };
		})
	);
</script>

<svelte:head><title>recap · Teams</title></svelte:head>

<h1>Teams</h1>
<p class="lede">Follow a team and its games come first on every night.</p>

<div class="conferences">
	{#each conferences as c (c.conference)}
		<section>
			<h2>{c.conference}</h2>
			{#each c.divisions as d (d.name)}
				<h3>{d.name}</h3>
				<ul>
					{#each d.teams as team (team.id)}
						<li style="--team: #{team.color}">
							<a href="/t/{team.abbr.toLowerCase()}">
								<TeamLogo {team} size={32} />
								<span class="name">{team.fullName}</span>
							</a>
							<FollowButton abbr={team.abbr} name={team.fullName} />
						</li>
					{/each}
				</ul>
			{/each}
		</section>
	{/each}
</div>

<style>
	h1 {
		margin: 1.25rem 0 0.25rem;
		font-family: var(--display);
		font-size: 2.6rem;
		text-transform: var(--display-case);
		line-height: 1;
	}
	.lede {
		margin: 0 0 1.5rem;
		color: var(--muted);
	}
	.conferences {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
		gap: 0 2.5rem;
		margin-bottom: 3rem;
	}
	h2 {
		margin: 0;
		font-family: var(--display);
		font-size: 1.6rem;
		text-transform: var(--display-case);
		color: var(--accent);
		letter-spacing: 0.06em;
	}
	h3 {
		margin: 1rem 0 0.4rem;
		font-family: var(--display);
		font-weight: 600;
		text-transform: var(--display-case);
		letter-spacing: 0.08em;
		font-size: 0.9rem;
		color: var(--muted);
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		border-top: 1px solid var(--line);
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding: 0.4rem 0.5rem 0.4rem 0.75rem;
		border-bottom: 1px solid var(--line);
		box-shadow: inset 3px 0 0 var(--team);
	}
	li a {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		min-width: 0;
		text-decoration: none;
	}
	.name {
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	li a:hover .name {
		text-decoration: underline;
	}
</style>
