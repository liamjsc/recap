<script lang="ts">
	import { logoSrc, type TeamLite } from '$lib/night';

	/** `board` logos sit on the always-dark score bug; page logos follow the page's scheme. */
	let { team, size = 32, board = false }: { team: TeamLite; size?: number; board?: boolean } = $props();
</script>

<img class="logo on-dark" class:paired={!board} src={logoSrc(team, size * 3, true)} alt="" width={size} height={size} loading="lazy" decoding="async" />
{#if !board}
	<img class="logo on-light" src={logoSrc(team, size * 3, false)} alt="" width={size} height={size} loading="lazy" decoding="async" />
{/if}

<style>
	.logo {
		flex: none;
		object-fit: contain;
	}
	.on-light {
		display: none;
	}
	:global([data-ui='b']) .paired {
		display: none;
	}
	:global([data-ui='b']) .on-light {
		display: inline;
	}
	@media (prefers-color-scheme: light) {
		:global([data-ui='a']) .paired {
			display: none;
		}
		:global([data-ui='a']) .on-light {
			display: inline;
		}
	}
</style>
