<script lang="ts">
	import FollowButton from '$lib/components/FollowButton.svelte';
	import ShareMeta from '$lib/components/ShareMeta.svelte';
	import TeamLogo from '$lib/components/TeamLogo.svelte';
	import { formatDate, formatDuration, formatTip, resultFor, type CardGame } from '$lib/night';
	import { usePrefs } from '$lib/prefs.svelte';

	let { data } = $props();
	const prefs = usePrefs();
	let revealed = $state(false);

	const team = $derived(data.team);
	const played = $derived(data.games.filter((g) => g.status === 'final' || g.status === 'live'));
	const finals = $derived(played.filter((g) => g.status === 'final'));
	const next = $derived(data.games.findLast((g) => g.status === 'scheduled'));
	const lastTen = $derived(finals.slice(0, 10).reverse());
	const ownRecord = (g: CardGame) => (g.home.id === team.id ? g.homeRecord : g.awayRecord);
	/** The NBA Cup final carries no record, since it does not count in the standings. */
	const record = $derived(finals.map(ownRecord).find((r) => r !== null) ?? null);
	const allShown = $derived(revealed || prefs.scores === 'shown');
	const shown = (g: CardGame) => allShown || prefs.shown(g.id);
	const opponent = (g: CardGame) => (g.home.id === team.id ? g.away : g.home);
	const where = (g: CardGame) => (g.home.id === team.id ? 'vs' : 'at');
	const ownScore = (g: CardGame) => (g.home.id === team.id ? g.homeScore : g.awayScore);
	const oppScore = (g: CardGame) => (g.home.id === team.id ? g.awayScore : g.homeScore);
</script>

<ShareMeta
	title="{team.fullName} highlights"
	description="Every {team.name} game this season with full-game highlights from the NBA, scores hidden until you ask."
	image={team.logoUrl}
	wide={false}
/>

<header class="team" style="--team: #{team.color}">
	<TeamLogo {team} size={88} />
	<div>
		<p class="eyebrow">{team.conference} · {team.division}</p>
		<h1>{team.fullName}</h1>
		<div class="actions">
			<FollowButton abbr={team.abbr} name={team.fullName} />
			{#if record}
				{#if allShown}
					<span class="record">{record}</span>
				{:else}
					<button class="reveal" onclick={() => (revealed = true)}>Show record and results</button>
				{/if}
			{/if}
		</div>
	</div>
</header>

<section class="strip">
	{#if next}
		<a class="next" href="/d/{next.date}">
			<span class="k">Next</span>
			<span>{formatDate(next.date, 'short')} · {where(next)} {opponent(next).name} · {formatTip(next.tipUtc)}</span>
		</a>
	{/if}
	{#if lastTen.length}
		<div class="last10" aria-label="Last {lastTen.length} games">
			<span class="k">Last {lastTen.length}</span>
			<ol>
				{#each lastTen as g (g.id)}
					{@const r = resultFor(g, team.id)}
					<li class:w={allShown && r === 'W'} class:l={allShown && r === 'L'}>
						{allShown ? r : '·'}
					</li>
				{/each}
			</ol>
		</div>
	{/if}
</section>

<h2>Season</h2>
{#if played.length === 0}
	<p class="none">No games played yet this season.</p>
{:else}
	<ol class="games">
		{#each played as g (g.id)}
			{@const video = g.full ?? g.extended}
			{@const opp = opponent(g)}
			<li>
				<a href="/g/{g.id}">
					<span class="thumb">
						{#if video}
							<img src="https://i.ytimg.com/vi/{video.youtubeId}/mqdefault.jpg" alt="" loading="lazy" />
							{#if video.durationS}<span class="dur">{formatDuration(video.durationS)}</span>{/if}
						{/if}
					</span>
					<span class="info">
						<span class="date">{formatDate(g.date, 'short')}{g.label ? ` · ${g.label}` : ''}</span>
						<span class="opp">
							{where(g)}
							<TeamLogo team={opp} size={22} />
							{opp.name}
						</span>
					</span>
					<span class="result">
						{#if g.status === 'live'}
							<span class="live">Live</span>
						{:else if shown(g)}
							<span class:w={resultFor(g, team.id) === 'W'}>{resultFor(g, team.id)}</span>
							{ownScore(g)}–{oppScore(g)}
						{:else}
							<span class="off">88–88</span>
						{/if}
					</span>
				</a>
			</li>
		{/each}
	</ol>
{/if}

<style>
	.team {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		margin: 1.5rem 0 1rem;
		padding-left: 1rem;
		box-shadow: inset 5px 0 0 var(--team);
	}
	.eyebrow {
		margin: 0;
		font-family: var(--display);
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: var(--display-case);
		color: var(--accent);
		font-size: 0.9rem;
	}
	h1 {
		margin: 0.1rem 0 0.5rem;
		font-family: var(--display);
		font-size: clamp(2rem, 7vw, 3.2rem);
		line-height: 0.95;
		text-transform: var(--display-case);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
	}
	.record {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.4rem;
		color: var(--accent);
		font-variant-numeric: tabular-nums;
	}
	.reveal {
		padding: 0.25rem 0.65rem;
		border: 1px dashed var(--line);
		border-radius: 999px;
		background: none;
		color: var(--muted);
		font-size: var(--small);
		cursor: pointer;
	}
	.strip {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 2rem;
		align-items: center;
		padding: 0.75rem 1rem;
		background: var(--surface);
		border: 1px solid var(--line);
		border-radius: var(--radius);
	}
	.k {
		font-family: var(--display);
		font-weight: 600;
		text-transform: var(--display-case);
		letter-spacing: 0.08em;
		color: var(--muted);
		margin-right: 0.6rem;
	}
	.next {
		text-decoration: none;
	}
	.next:hover span:last-child {
		text-decoration: underline;
	}
	.last10 {
		display: flex;
		align-items: center;
	}
	.last10 ol {
		display: flex;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.last10 li {
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 4px;
		background: var(--surface-2);
		font-family: var(--display);
		font-weight: 700;
		color: var(--muted);
	}
	.last10 li.w {
		background: var(--accent);
		color: var(--accent-ink);
	}
	.last10 li.l {
		background: var(--surface-2);
		color: var(--fg);
	}
	h2 {
		margin: 1.75rem 0 0.5rem;
		font-family: var(--display);
		text-transform: var(--display-case);
		letter-spacing: 0.06em;
		font-size: 1.3rem;
	}
	.games {
		list-style: none;
		margin: 0 0 3rem;
		padding: 0;
		border-top: 1px solid var(--line);
	}
	.games a {
		display: grid;
		grid-template-columns: 7rem 1fr auto;
		align-items: center;
		gap: 0.9rem;
		padding: 0.5rem 0;
		border-bottom: 1px solid var(--line);
		text-decoration: none;
	}
	.games a:hover .opp {
		text-decoration: underline;
	}
	.thumb {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: 6px;
		overflow: hidden;
		background: var(--board);
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.dur {
		position: absolute;
		right: 0.25rem;
		bottom: 0.25rem;
		padding: 0 0.25rem;
		border-radius: 3px;
		background: rgb(6 8 12 / 0.85);
		color: #f4f5f7;
		font-size: 0.7rem;
		font-variant-numeric: tabular-nums;
	}
	.info {
		display: grid;
		gap: 0.15rem;
		min-width: 0;
	}
	.date {
		color: var(--muted);
		font-size: var(--small);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.opp {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-weight: 500;
	}
	.result {
		font-family: var(--display);
		font-weight: 700;
		font-size: 1.2rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.result .w {
		color: var(--accent);
	}
	.result .off {
		color: var(--led-off);
	}
	@media (prefers-color-scheme: light) {
		:global([data-ui='a']) .result .off {
			color: #e6d3ad;
		}
	}
	.result .live {
		color: var(--live);
		text-transform: var(--display-case);
	}
	.none {
		color: var(--muted);
	}
</style>
