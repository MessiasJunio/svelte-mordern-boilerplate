<script module lang="ts">
	import preview from '../../../.storybook/preview';
	import Logo from './Logo.svelte';

	const { Story } = preview.meta({
		component: Logo,
		parameters: { backgrounds: { options: { brand: { name: 'Brand', value: '#3d5afe' } } } },
		globals: { backgrounds: { value: 'brand' } }
	});
</script>

<Story name="Large" args={{ class: 'size-[72px]' }} />

<Story name="Small" args={{ class: 'size-10' }} />
