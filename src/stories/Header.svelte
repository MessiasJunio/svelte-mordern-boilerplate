<script lang="ts">
	import Button from './Button.svelte';

	interface Props {
		user?: { name: string };
		onLogin?: () => void;
		onLogout?: () => void;
		onCreateAccount?: () => void;
	}

	const { user, onLogin, onLogout, onCreateAccount }: Props = $props();
</script>

<header>
	<div
		class="flex items-center justify-between border-b border-black/10 px-5 py-[15px] font-['Nunito_Sans','Helvetica_Neue',Helvetica,Arial,sans-serif]"
	>
		<div>
			<svg
				class="inline-block align-top"
				width="32"
				height="32"
				viewBox="0 0 32 32"
				xmlns="http://www.w3.org/2000/svg"
			>
				<g fill="none" fill-rule="evenodd">
					<path
						d="M10 0h12a10 10 0 0110 10v12a10 10 0 01-10 10H10A10 10 0 010 22V10A10 10 0 0110 0z"
						fill="#FFF"
					/>
					<path
						d="M5.3 10.6l10.4 6v11.1l-10.4-6v-11zm11.4-6.2l9.7 5.5-9.7 5.6V4.4z"
						fill="#555AB9"
					/>
					<path d="M27.2 10.6v11.2l-10.5 6V16.5l10.5-6zM15.7 4.4v11L6 10l9.7-5.5z" fill="#91BAF8" />
				</g>
			</svg>
			<h1 class="my-1.5 ml-2.5 inline-block align-top text-[20px] leading-none font-bold">Acme</h1>
		</div>
		<div class="[&>button+button]:ml-2.5">
			{#if user}
				<span class="mr-2.5 text-[14px] text-[#333]">
					Welcome, <b>{user.name}</b>!
				</span>
				<Button size="small" onclick={onLogout} label="Log out" />
			{:else}
				<Button size="small" onclick={onLogin} label="Log in" />
				<Button primary size="small" onclick={onCreateAccount} label="Sign up" />
			{/if}
		</div>
	</div>
</header>
