<script lang="ts">
	import './estilo.css';
	import './staging.css';
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { session, type Account } from '#lib/auth/session.svelte.ts';
	import { environment } from '#lib/firebase/config.ts';
	import { startApp } from '#lib/mepro/app.ts';

	let running = $state(false);
	let loadError = $state('');
	const error = $derived(session.error || loadError);

	onMount(() => session.start());

	$effect(() => {
		if (session.status === 'signed-out') location.replace(resolve('/login'));
		else if (session.account) void open(session.account);
	});

	async function open(account: Account) {
		try {
			await startApp(account);
			running = true;
		} catch (cause) {
			console.error(cause);
			loadError = 'Não foi possível carregar o aplicativo.';
		}
	}

	/** Calls a function of the app scripts in `#lib/mepro/js`, which are globals. */
	function call(name: string, ...args: unknown[]) {
		const scripts = window as unknown as Record<
			string,
			((...args: unknown[]) => unknown) | undefined
		>;
		return scripts[name]?.(...args);
	}
</script>

<svelte:head>
	<title>MEPRO APP</title>
	<meta name="theme-color" content="#3D5AFE" />
	<link rel="manifest" href="/manifest.webmanifest" />
</svelte:head>

<!-- The app scripts find these elements by id and fill them in. -->
<header>
	<div class="logo" id="hlogo">
		<span class="elh" id="hlogoImg" role="img"></span><svg
			class="mlogo"
			viewBox="0 0 100 100"
			aria-hidden="true"
		>
			<circle cx="48" cy="52" r="44" fill="#fff" />
			<path
				d="M27 68V42a11 11 0 0 1 22 0v26M49 42a11 11 0 0 1 22 0v26"
				fill="none"
				stroke="#10131f"
				stroke-width="9"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<circle cx="79" cy="15" r="11.5" fill="#FF6B4A" stroke="var(--pri)" stroke-width="4" />
		</svg>
	</div>
	<!-- Opens the company list for a master, who also has it in the settings. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="htt" id="htt" onclick={() => call('isMaster') && call('abrirEmpresas')}>
		<h1 id="ttl">MEPRO APP</h1>
		<div class="hemp" id="hemp"></div>
	</div>
	<span class="ndot ok" id="nuvemDot" title="Sincronizado"></span>
	<button
		class="hbtn"
		id="hsup"
		onclick={() => call('abrirSuporte')}
		aria-label="Ajuda e suporte"
		title="Ajuda e suporte"
		style="display:none"
	>
		<svg
			viewBox="0 0 24 24"
			width="20"
			height="20"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
		>
			<circle cx="12" cy="12" r="9.5" />
			<path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4" />
			<circle cx="12" cy="17.6" r=".6" fill="currentColor" />
		</svg><span class="hsupdot" id="hsupDot" style="display:none"></span>
	</button>
	<button class="hbtn" id="hcfg" onclick={() => call('openSettings')} aria-label="Configurações">
		<svg viewBox="0 0 24 24" width="20" height="20">
			<circle cx="12" cy="12" r="3" />
			<path
				d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
			/>
		</svg>
	</button>
</header>
{#if !running}
	<div class="empty">
		{#if error}
			<div><b>Sem conexão com a nuvem</b><br />{error}</div>
			<br />
			<button class="btn" onclick={() => location.reload()}>Tentar novamente</button>
			<button class="btn sec" onclick={() => session.logout()}>Sair</button>
		{:else}
			<div class="spin"></div>
			<div style="margin-top:10px">
				{session.status === 'connecting' ? 'Conectando…' : 'Entrando…'}
			</div>
		{/if}
	</div>
{/if}
<main id="main"></main>
<button class="fab" id="fab" onclick={() => call('fabAction')} aria-label="Adicionar">
	<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>
</button>
<nav id="nav"></nav>
<!-- The sheet also has its own close button. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div id="ov" onclick={() => call('closeSheet')}></div>
<div id="sheet"></div>
<div id="dlg">
	<div class="box">
		<p id="dlgmsg"></p>
		<div class="btns">
			<button class="btn sec" onclick={() => call('dlgClose')}>Cancelar</button><button
				class="btn bad"
				id="dlgok"
			>
				Confirmar
			</button>
		</div>
	</div>
</div>
<div id="toast"></div>
<input
	type="file"
	id="evidIn"
	accept="image/*"
	style="display:none"
	onchange={(event) => call('evidSelecionada', event.currentTarget)}
/>
<input
	type="file"
	id="fotoIn"
	accept="image/*"
	style="display:none"
	onchange={(event) => call('fotoSelecionada', event.currentTarget)}
/>
<input
	type="file"
	id="cliFotoIn"
	accept="image/*"
	style="display:none"
	onchange={(event) => call('cliFotoSel', event.currentTarget)}
/>
<input
	type="file"
	id="prodFotoIn"
	accept="image/*"
	style="display:none"
	onchange={(event) => call('prodFotoSel', event.currentTarget)}
/>
<input
	type="file"
	id="logoIn"
	accept="image/*"
	style="display:none"
	onchange={(event) => call('logoSel', event.currentTarget)}
/>
<input
	type="file"
	id="fileIn"
	accept=".json,application/json"
	style="display:none"
	onchange={(event) => call('importFile', event.currentTarget)}
/>

{#if environment === 'staging'}
	<div id="ambTeste">AMBIENTE DE TESTE (staging) · cópia da produção</div>
{/if}
