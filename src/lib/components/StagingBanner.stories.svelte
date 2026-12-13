<script module lang="ts">
	import preview from '../../../.storybook/preview';
	import StagingBanner from './StagingBanner.svelte';

	const { Story } = preview.meta({
		component: StagingBanner,
		parameters: { layout: 'fullscreen' }
	});
</script>

<Story name="Default" />
