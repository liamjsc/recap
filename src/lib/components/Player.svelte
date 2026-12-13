<script lang="ts">
	import { formatDuration, thumbSrcset, type VideoLite } from '$lib/night';

	let {
		video,
		label,
		sizes = '(min-width: 760px) 420px, 100vw'
	}: { video: VideoLite; label: string; sizes?: string } = $props();

	let playing = $state(false);
</script>

<div class="frame">
	{#if playing}
		<iframe
			src="https://www.youtube-nocookie.com/embed/{video.youtubeId}?autoplay=1&rel=0&playsinline=1"
			title={label}
			allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
			allowfullscreen
		></iframe>
	{:else}
		<button
			class="poster"
			onclick={() => (playing = true)}
			aria-label="Play {label}"
		>
			<img srcset={thumbSrcset(video)} {sizes} src={video.thumbnailUrl} alt="" loading="lazy" decoding="async" />
			<span class="play" aria-hidden="true"></span>
			{#if video.durationS}<span class="duration">{formatDuration(video.durationS)}</span>{/if}
		</button>
	{/if}
</div>

<style>
	.frame {
		position: relative;
		aspect-ratio: 16 / 9;
		background: var(--board);
		overflow: hidden;
	}
	iframe,
	.poster,
	.poster img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.poster {
		padding: 0;
		background: none;
		cursor: pointer;
	}
	.poster img {
		object-fit: cover;
		transition: transform 300ms ease, filter 300ms ease;
		filter: saturate(0.9);
	}
	.poster:focus-visible {
		outline-offset: -3px;
	}
	.poster:hover img {
		transform: scale(1.03);
		filter: saturate(1.1);
	}
	.play {
		position: absolute;
		left: 50%;
		top: 50%;
		width: 3.5rem;
		height: 3.5rem;
		translate: -50% -50%;
		border-radius: 50%;
		background: rgb(6 8 12 / 0.72);
		border: 2px solid var(--led-on);
	}
	.play::after {
		content: '';
		position: absolute;
		left: 54%;
		top: 50%;
		translate: -50% -50%;
		border-style: solid;
		border-width: 0.6rem 0 0.6rem 1rem;
		border-color: transparent transparent transparent var(--led-on);
	}
	.duration {
		position: absolute;
		right: 0.5rem;
		bottom: 0.5rem;
		padding: 0.1rem 0.4rem;
		border-radius: 4px;
		background: rgb(6 8 12 / 0.85);
		color: #f4f5f7;
		font-family: var(--display);
		font-weight: 600;
		font-size: 0.95rem;
		letter-spacing: 0.04em;
		font-variant-numeric: tabular-nums;
	}
</style>
