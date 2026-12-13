<script lang="ts">
	interface Props {
		/** Is this the principal call to action on the page? */
		primary?: boolean;
		/** What background color to use */
		backgroundColor?: string;
		/** How large should the button be? */
		size?: 'small' | 'medium' | 'large';
		/** Button contents */
		label: string;
		/** The onclick event handler */
		onclick?: () => void;
	}

	const { primary = false, backgroundColor, size = 'medium', label, ...props }: Props = $props();

	const modes = {
		primary: 'bg-[#555ab9] text-white',
		secondary: 'bg-transparent text-[#333] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.15)]'
	};
	const sizes = {
		small: 'px-4 py-2.5 text-[12px]',
		medium: 'px-5 py-[11px] text-[14px]',
		large: 'px-6 py-3 text-[16px]'
	};
	let style = $derived(backgroundColor ? `background-color: ${backgroundColor}` : '');
</script>

<button
	type="button"
	class={[
		"inline-block cursor-pointer rounded-[3em] border-0 font-['Nunito_Sans','Helvetica_Neue',Helvetica,Arial,sans-serif] leading-none font-bold",
		sizes[size],
		modes[primary ? 'primary' : 'secondary']
	]}
	{style}
	{...props}
>
	{label}
</button>
