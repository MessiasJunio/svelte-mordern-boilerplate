<script module lang="ts">
	import preview from '../../../.storybook/preview';
	import Loading from './Loading.svelte';

	const { Story } = preview.meta({ component: Loading, parameters: { layout: 'fullscreen' } });
</script>

<Story name="Connecting" args={{ label: 'Conectando…' }} />

<Story name="Entering" args={{ label: 'Entrando…' }} />
