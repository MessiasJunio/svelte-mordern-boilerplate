<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { Credentials } from '#lib/auth/credentials.ts';
	import Logo from './Logo.svelte';

	type Props = {
		/** Returns the error to show, or `null` when the login was accepted. */
		onlogin: (credentials: Credentials) => Promise<string | null>;
		/** Why the last session ended. */
		message?: string;
		/** The login was accepted and the session is loading. */
		busy?: boolean;
	};

	let { onlogin, message = '', busy = false }: Props = $props();

	let username = $state('');
	let password = $state('');
	let keep = $state(true);
	let website = $state('');
	let showPassword = $state(false);
	let submitting = $state(false);
	let error = $state<string | null>(null);

	let usernameInput: HTMLInputElement;
	let passwordInput: HTMLInputElement;

	const waiting = $derived(submitting || busy);
	const alert = $derived(waiting ? '' : (error ?? message));

	onMount(() => usernameInput.focus());

	$effect(() => {
		// The session ended after the login was accepted: ask for the password again.
		if (message) password = '';
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (waiting) return;
		if (!username.trim() || !password) {
			error = 'Informe usuário e senha.';
			return;
		}
		submitting = true;
		error = null;
		try {
			error = await onlogin({ username, password, keep, website });
		} finally {
			submitting = false;
		}
		if (error) {
			password = '';
			await tick();
			passwordInput.focus();
		}
	}

	const field =
		'w-full rounded-[11px] border-line bg-white px-3 py-[11px] focus:border-brand focus:ring-3 focus:ring-brand/20';
	const label = 'mx-0.5 mt-2.5 mb-1 block text-[13px] font-semibold text-muted';
</script>

<main
	class="flex min-h-dvh items-center justify-center bg-linear-160 from-brand-light via-brand via-45% to-brand-dark p-6 text-[15px] text-ink"
>
	<form
		onsubmit={submit}
		autocomplete="on"
		class="relative w-full max-w-[380px] rounded-[22px] bg-white px-[22px] pt-[26px] pb-[22px] shadow-[0_20px_50px_rgb(0_0_0/0.3)]"
	>
		<h1
			class="-mx-0.5 -mt-1.5 mb-3 flex items-center justify-center gap-3.5 rounded-[18px] bg-brand px-4 py-[18px] leading-none text-white"
		>
			<Logo class="size-[72px] flex-none" />
			<span class="flex flex-col">
				<span class="text-[40px] font-extrabold tracking-[-0.5px]">MEPRO</span>
				<span class="mt-1.5 ml-1 text-[13px] font-semibold tracking-[5px]">APP</span>
			</span>
		</h1>
		<p class="mt-0.5 mb-2 text-center text-sm text-muted">Entre com seu usuário</p>

		<label for="username" class={label}>Usuário</label>
		<input
			bind:this={usernameInput}
			bind:value={username}
			id="username"
			name="username"
			autocomplete="username"
			autocapitalize="none"
			autocorrect="off"
			spellcheck="false"
			class={field}
		/>

		<label for="password" class={label}>Senha</label>
		<div class="relative">
			<input
				bind:this={passwordInput}
				bind:value={password}
				id="password"
				name="password"
				type={showPassword ? 'text' : 'password'}
				autocomplete="current-password"
				class={[field, 'pr-[46px]']}
			/>
			<button
				type="button"
				aria-label="Mostrar senha"
				aria-pressed={showPassword}
				onclick={() => (showPassword = !showPassword)}
				class={[
					'absolute top-1/2 right-1 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-brand',
					showPassword ? 'text-brand' : 'text-muted'
				]}
			>
				<svg
					viewBox="0 0 24 24"
					class="size-5 fill-none stroke-current stroke-2"
					aria-hidden="true"
				>
					<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
					<circle cx="12" cy="12" r="3" />
				</svg>
			</button>
		</div>

		<div aria-hidden="true" class="absolute -left-[9999px] size-px overflow-hidden opacity-0">
			<input bind:value={website} name="website" type="text" tabindex="-1" autocomplete="off" />
		</div>

		<label class="mx-0.5 mt-3 flex items-center gap-2 text-[14.5px] font-semibold text-muted">
			<input
				bind:checked={keep}
				type="checkbox"
				class="size-5 rounded border-line text-brand focus:ring-brand"
			/>
			Manter conectado neste aparelho
		</label>

		<p role="alert" class="mt-2 min-h-[18px] text-center text-[13.5px] text-danger">
			{#if alert}{alert}{/if}
		</p>

		<button
			type="submit"
			disabled={waiting}
			class="mt-2 w-full cursor-pointer rounded-xl bg-brand px-3.5 py-3 text-[14.5px] font-semibold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-default disabled:bg-brand-dark"
		>
			{waiting ? 'Entrando…' : 'Entrar'}
		</button>
	</form>
</main>
