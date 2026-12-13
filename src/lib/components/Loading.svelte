<script lang="ts">
	let { label }: { label: string } = $props();
</script>

<div role="status" class="flex min-h-dvh flex-col items-center justify-center gap-3 text-muted">
	<span
		class="size-8 animate-spin rounded-full border-3 border-line border-t-brand motion-reduce:animate-none"
	></span>
	{label}
</div>
