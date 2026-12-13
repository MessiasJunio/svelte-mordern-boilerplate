<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	let { class: className }: { class?: ClassValue } = $props();
</script>

<svg viewBox="0 0 100 100" aria-hidden="true" class={className}>
	<circle cx="48" cy="52" r="44" fill="#fff" />
	<path
		d="M27 68V42a11 11 0 0 1 22 0v26M49 42a11 11 0 0 1 22 0v26"
		fill="none"
		stroke="#10131f"
		stroke-width="9"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<circle cx="79" cy="15" r="11.5" stroke-width="4" class="fill-accent stroke-brand" />
</svg>
