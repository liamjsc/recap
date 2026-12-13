<script lang="ts">
	import { logoSrc, type TeamLite } from '$lib/night';

	let { team, size = 32, dark = true }: { team: TeamLite; size?: number; dark?: boolean } = $props();
</script>

<img
	class="logo"
	src={logoSrc(team, size * 3, dark)}
	alt=""
	width={size}
	height={size}
	loading="lazy"
	decoding="async"
/>

<style>
	.logo {
		flex: none;
		object-fit: contain;
	}
</style>
